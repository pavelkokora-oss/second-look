import type Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "./prompt";
import { TOOLS, TOOL_LABELS, runTool } from "./tools";
import type { AgentEvent } from "./run";

/**
 * Same agent as run.ts, routed through OpenRouter's OpenAI-style chat API.
 * Used when OPENROUTER_API_KEY is set. Note: OpenRouter is a third party, so
 * patient messages and documents pass through it on the way to the model.
 */
const URL = "https://openrouter.ai/api/v1/chat/completions";
const MAX_TOOL_ROUNDS = 8;

export const hasOpenRouter = () => Boolean(process.env.OPENROUTER_API_KEY);
const model = () => process.env.OPENROUTER_MODEL || "anthropic/claude-opus-5.5";

type Part =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "file"; file: { filename: string; file_data: string } };
type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
type Msg =
  | { role: "system"; content: string }
  | { role: "user"; content: string | Part[] }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

/** Converts the Claude-format history built in run.ts into OpenRouter's format. */
function convert(history: Anthropic.Beta.BetaMessageParam[]): Msg[] {
  const out: Msg[] = [{ role: "system", content: SYSTEM_PROMPT }];
  for (const m of history) {
    if (m.role === "assistant") {
      out.push({ role: "assistant", content: typeof m.content === "string" ? m.content : "" });
      continue;
    }
    if (typeof m.content === "string") {
      out.push({ role: "user", content: m.content });
      continue;
    }
    const parts: Part[] = [];
    for (const b of m.content ?? []) {
      if (b.type === "text") parts.push({ type: "text", text: b.text });
      else if (b.type === "image" && b.source.type === "base64")
        parts.push({ type: "image_url", image_url: { url: `data:${b.source.media_type};base64,${b.source.data}` } });
      else if (b.type === "document" && b.source.type === "base64")
        parts.push({
          type: "file",
          file: { filename: b.title ?? "document.pdf", file_data: `data:application/pdf;base64,${b.source.data}` },
        });
    }
    out.push({ role: "user", content: parts });
  }
  return out;
}

const tools = TOOLS.map((t) => ({
  type: "function" as const,
  function: { name: t.name, description: t.description, parameters: t.input_schema },
}));

class OpenRouterError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** One streamed request: forwards text deltas, collects tool calls. */
async function streamOnce(messages: Msg[], emit: (e: AgentEvent) => void) {
  const res = await fetch(URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "X-Title": "Second Look",
    },
    body: JSON.stringify({ model: model(), messages, tools, stream: true, max_tokens: 16000 }),
  });
  if (!res.ok || !res.body) {
    throw new OpenRouterError(res.status, `OpenRouter ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }

  let text = "";
  let finish: string | null = null;
  const calls: ToolCall[] = [];
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue; // skips ": OPENROUTER PROCESSING" keep-alives
      const data = line.slice(6).trim();
      if (data === "[DONE]") continue;
      const chunk = JSON.parse(data);
      if (chunk.error) throw new OpenRouterError(chunk.error.code ?? 500, chunk.error.message);
      const choice = chunk.choices?.[0];
      if (!choice) continue;
      const d = choice.delta ?? {};
      if (d.content) {
        text += d.content;
        emit({ type: "text", delta: d.content });
      }
      for (const tc of d.tool_calls ?? []) {
        const c = (calls[tc.index] ??= { id: "", type: "function", function: { name: "", arguments: "" } });
        if (tc.id) c.id = tc.id;
        if (tc.function?.name) c.function.name += tc.function.name;
        if (tc.function?.arguments) c.function.arguments += tc.function.arguments;
      }
      if (choice.finish_reason) finish = choice.finish_reason;
    }
  }
  return { text, calls: calls.filter(Boolean), finish };
}

export async function runOpenRouter(
  history: Anthropic.Beta.BetaMessageParam[],
  ctx: { caseId: string; conversationId: string },
  emit: (e: AgentEvent) => void,
): Promise<string> {
  const messages = convert(history);
  let finalText = "";
  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const { text, calls } = await streamOnce(messages, emit);
    finalText += text;
    if (calls.length === 0) return finalText;

    messages.push({ role: "assistant", content: text || null, tool_calls: calls });
    for (const c of calls) {
      emit({ type: "tool", label: TOOL_LABELS[c.function.name] ?? c.function.name });
      let input: unknown;
      try {
        input = JSON.parse(c.function.arguments || "{}");
      } catch {
        messages.push({ role: "tool", tool_call_id: c.id, content: "Error: tool arguments were not valid JSON." });
        continue;
      }
      const r = await runTool(c.function.name, input, ctx);
      messages.push({ role: "tool", tool_call_id: c.id, content: r.isError ? `Error: ${r.content}` : r.content });
    }
    if (finalText && !finalText.endsWith("\n")) {
      finalText += "\n\n";
      emit({ type: "text", delta: "\n\n" });
    }
  }
  return finalText;
}
