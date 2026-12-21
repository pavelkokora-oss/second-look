import Anthropic from "@anthropic-ai/sdk";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { SYSTEM_PROMPT } from "./prompt";
import { redact } from "./redact";
import { TOOLS, TOOL_LABELS, runTool } from "./tools";
import { listDocuments, listMessages } from "@/lib/cases";
import { hasOpenRouter, runOpenRouter } from "./openrouter";

export const MODEL = "claude-opus-5-5";
const MAX_TOOL_ROUNDS = 8;

export type AgentEvent =
  | { type: "text"; delta: string }
  | { type: "tool"; label: string }
  | { type: "error"; message: string };

type Emit = (e: AgentEvent) => void;

/**
 * True when the SDK can find Claude credentials: an API key in the environment,
 * or a local `ant auth login` sign-in (the SDK reads it on its own; we only
 * check that the profile exists and never open the credentials file).
 */
export function hasApiKey() {
  if (hasOpenRouter()) return true;
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) return true;
  const dir = process.env.ANTHROPIC_CONFIG_DIR ?? join(homedir(), ".config", "anthropic");
  return existsSync(join(dir, "credentials", "default.json"));
}

/** Rebuilds the conversation for the API from stored chat messages and documents. */
async function buildHistory(
  caseId: string,
  conversationId: string,
): Promise<Anthropic.Beta.BetaMessageParam[]> {
  const [msgs, docs] = await Promise.all([listMessages(caseId, conversationId), listDocuments(caseId)]);
  const docById = new Map(docs.map((d) => [d.id, d]));
  const history: Anthropic.Beta.BetaMessageParam[] = [];

  for (const m of msgs) {
    if (m.role === "assistant") {
      history.push({ role: "assistant", content: m.content });
      continue;
    }
    const blocks: Anthropic.Beta.BetaContentBlockParam[] = [];
    for (const id of JSON.parse(m.documentIds) as string[]) {
      const doc = docById.get(id);
      if (!doc) continue;
      const data = (await readFile(doc.storagePath)).toString("base64");
      if (doc.mimeType === "application/pdf") {
        blocks.push({
          type: "document",
          title: doc.fileName,
          source: { type: "base64", media_type: "application/pdf", data },
        });
      } else {
        blocks.push({
          type: "image",
          source: {
            type: "base64",
            media_type: doc.mimeType as "image/png" | "image/jpeg" | "image/webp",
            data,
          },
        });
      }
    }
    const text =
      m.role === "doctor"
        ? `[Doctor ${m.authorName ?? ""}, reviewing physician on this platform]: ${m.content}`
        : redact(m.content);
    blocks.push({ type: "text", text: text || "(attached documents)" });
    history.push({ role: "user", content: blocks });
  }
  return history;
}

/**
 * Runs one assistant turn: streams text to `emit`, executes tools in a loop,
 * and returns the final assistant text to store.
 */
export async function runAgent(caseId: string, conversationId: string, emit: Emit): Promise<string> {
  if (!hasApiKey()) return runDemo(emit);
  if (hasOpenRouter()) return runOpenRouter(await buildHistory(caseId, conversationId), { caseId, conversationId }, emit);

  const client = new Anthropic();
  const messages = await buildHistory(caseId, conversationId);
  let finalText = "";

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages,
      output_config: { effort: "high" },
      // Caches everything up to the last block, so documents in the history
      // are billed at the cache rate on later turns.
      cache_control: { type: "ephemeral" },
      // If the model declines (safety classifier), the API retries on a fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    let roundText = "";
    stream.on("text", (delta) => {
      roundText += delta;
      emit({ type: "text", delta });
    });

    const message = await stream.finalMessage();
    finalText += roundText;

    if (message.stop_reason === "refusal") {
      const note =
        "\n\nI can't help with this request here. Please talk to your oncology team about it.";
      emit({ type: "text", delta: note });
      return finalText + note;
    }
    if (message.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: message.content });
      continue;
    }

    const toolUses = message.content.filter(
      (b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use",
    );
    if (toolUses.length === 0 || message.stop_reason !== "tool_use") return finalText;

    messages.push({ role: "assistant", content: message.content });
    const results = await Promise.all(
      toolUses.map(async (t) => {
        emit({ type: "tool", label: TOOL_LABELS[t.name] ?? t.name });
        const r = await runTool(t.name, t.input, { caseId, conversationId });
        return {
          type: "tool_result" as const,
          tool_use_id: t.id,
          content: r.content,
          is_error: r.isError,
        };
      }),
    );
    // All results go back in one user message so parallel tool use keeps working.
    messages.push({ role: "user", content: results });
    if (finalText && !finalText.endsWith("\n")) {
      finalText += "\n\n";
      emit({ type: "text", delta: "\n\n" });
    }
  }
  return finalText;
}

/** Without an API key the app still runs end to end, with a clearly labelled reply. */
async function runDemo(emit: Emit): Promise<string> {
  const text =
    "**Demo mode.** No Claude API key is configured, so this reply is a placeholder, not an analysis.\n\n" +
    "Sign in with `ant auth login` (or add `ANTHROPIC_API_KEY` to `.env.local`) and restart the server. After that, I will read your uploaded documents, explain them in plain language, remember your case, and search recruiting clinical trials.";
  for (const word of text.split(/(\s+)/)) {
    emit({ type: "text", delta: word });
    await new Promise((r) => setTimeout(r, 12));
  }
  return text;
}
