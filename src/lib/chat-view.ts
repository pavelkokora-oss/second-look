import type { ChatMessage } from "@/components/chat";
import { listDocuments, listMessages } from "@/lib/cases";

/** Stored messages and documents shaped for the chat UI (one conversation, or the whole case). */
export async function loadChat(caseId: string, conversationId?: string) {
  const [msgs, docs] = await Promise.all([listMessages(caseId, conversationId), listDocuments(caseId)]);
  const names = new Map(docs.map((d) => [d.id, d.fileName]));
  const messages: ChatMessage[] = msgs.map((m) => ({
    id: m.id,
    role: m.role as ChatMessage["role"],
    content: m.content,
    authorName: m.authorName,
    steps: JSON.parse(m.steps) as string[],
    seconds: m.seconds,
    documents: (JSON.parse(m.documentIds) as string[])
      .filter((id) => names.has(id))
      .map((id) => ({ id, fileName: names.get(id)! })),
  }));
  return { messages, documents: docs };
}
