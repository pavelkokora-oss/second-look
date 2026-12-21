import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  FREE_MESSAGES_PER_MONTH,
  createConversation,
  getConversation,
  getOrCreateCase,
  getOwnDocument,
  messagesThisMonth,
} from "@/lib/cases";
import { runAgent, type AgentEvent } from "@/lib/agent/run";

export const maxDuration = 300;

const Body = z.object({
  message: z.string().max(20_000),
  documentIds: z.array(z.string()).max(10).default([]),
  conversationId: z.string().nullish(),
});

type StreamEvent = AgentEvent | { type: "done" } | { type: "conversation"; id: string };

/** Streams one assistant turn as newline-delimited JSON events. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });

  const parsed = Body.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const { message, documentIds } = parsed.data;
  if (!message.trim() && documentIds.length === 0) {
    return Response.json({ error: "Empty message" }, { status: 400 });
  }

  const c = await getOrCreateCase(user.id);
  if (user.plan !== "plus" && (await messagesThisMonth(c.id)) >= FREE_MESSAGES_PER_MONTH) {
    return Response.json(
      { error: `You've used your ${FREE_MESSAGES_PER_MONTH} free messages this month.`, limit: true },
      { status: 402 },
    );
  }
  // Only the owner's documents can be attached.
  for (const id of documentIds) {
    if (!(await getOwnDocument(user.id, id))) {
      return Response.json({ error: "Unknown document" }, { status: 400 });
    }
  }

  let conversationId = parsed.data.conversationId ?? null;
  if (conversationId && !(await getConversation(c.id, conversationId))) {
    return Response.json({ error: "Unknown conversation" }, { status: 404 });
  }
  const isNew = !conversationId;
  if (!conversationId) {
    const firstDoc = documentIds.length ? (await getOwnDocument(user.id, documentIds[0]))?.fileName : "";
    conversationId = await createConversation(c.id, message || firstDoc || "");
  }
  const convId = conversationId;
  const touch = () =>
    db.update(schema.conversations).set({ updatedAt: new Date() }).where(eq(schema.conversations.id, convId));

  await db.insert(schema.messages).values({
    id: crypto.randomUUID(),
    caseId: c.id,
    conversationId: convId,
    role: "user",
    content: message,
    documentIds: JSON.stringify(documentIds),
    authorName: user.name,
  });
  await touch();

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: StreamEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      if (isNew) send({ type: "conversation", id: convId });

      // Work log shown above the reply ("Worked for 12s").
      const steps: string[] = documentIds.length ? ["Reading your documents"] : [];
      const started = Date.now();
      const emit = (e: AgentEvent) => {
        if (e.type === "tool" && steps.at(-1) !== e.label) steps.push(e.label);
        send(e);
      };
      try {
        const text = await runAgent(c.id, convId, emit);
        if (text.trim()) {
          await db.insert(schema.messages).values({
            id: crypto.randomUUID(),
            caseId: c.id,
            conversationId: convId,
            role: "assistant",
            content: text,
            steps: JSON.stringify(steps),
            seconds: Math.max(1, Math.round((Date.now() - started) / 1000)),
          });
          await touch();
        }
        send({ type: "done" });
      } catch (err) {
        console.error("agent error", err);
        const status = (err as { status?: number }).status;
        const text = String((err as Error).message ?? "");
        const message =
          status === 401
            ? "The AI provider rejected the credentials. Check the key or sign-in and restart the server."
            : status === 402
              ? "The OpenRouter account is out of credits. Top it up at openrouter.ai/settings/credits."
              : /credit balance/i.test(text)
                ? "The Claude Console account has no API credits. Add credits under Billing at platform.claude.com."
                : status === 429
                  ? "Too many requests right now. Please try again in a minute."
                  : "Something went wrong. Please try again in a minute.";
        send({ type: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
