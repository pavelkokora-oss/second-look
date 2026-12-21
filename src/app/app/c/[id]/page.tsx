import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getConversation } from "@/lib/cases";
import { loadChat } from "@/lib/chat-view";
import { chatContext, hasOpenReview } from "@/lib/chat-page";
import { Chat } from "@/components/chat";

async function Conversation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await chatContext();
  if (!ctx) return null;
  const conv = await getConversation(ctx.case.id, id);
  if (!conv) notFound();
  const [{ messages }, reviewOpen] = await Promise.all([
    loadChat(ctx.case.id, conv.id),
    hasOpenReview(ctx.case.id, conv.id),
  ]);
  return (
    <Chat
      key={conv.id}
      initial={messages}
      conversationId={conv.id}
      title={conv.title}
      demo={ctx.demo}
      remaining={ctx.remaining}
      guest={ctx.guest}
      reviewOpen={reviewOpen}
    />
  );
}

export default function Page({ params }: PageProps<"/app/c/[id]">) {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading…</div>}>
      <Conversation params={params} />
    </Suspense>
  );
}
