import { Suspense } from "react";
import { chatContext } from "@/lib/chat-page";
import { Chat } from "@/components/chat";

async function NewChat() {
  const ctx = await chatContext();
  if (!ctx) return null; // the layout shows the guest start screen
  return (
    <Chat
      key="new"
      initial={[]}
      conversationId={null}
      demo={ctx.demo}
      remaining={ctx.remaining}
      guest={ctx.guest}
      reviewOpen={false}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading…</div>}>
      <NewChat />
    </Suspense>
  );
}
