"use client";

import { useRef, useState } from "react";
import { requestDoctorReview } from "@/app/app/actions";

/** Composer button: sends this conversation to a human oncologist. */
export function AskSpecialist({ conversationId, alreadyOpen }: { conversationId: string | null; alreadyOpen: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sent, setSent] = useState(alreadyOpen);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="flex items-center gap-1.5 rounded-full border border-clay/40 px-3 py-1.5 text-sm text-clay hover:bg-clay-soft"
      >
        <span className="text-base leading-none">+</span> Ask a specialist
      </button>
      <dialog
        ref={dialog}
        className="m-auto w-[min(100%-2rem,28rem)] rounded-3xl border border-line bg-card p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="p-6">
          <div className="flex items-start justify-between">
            <h2 className="font-serif text-2xl">Ask a specialist</h2>
            <button onClick={() => dialog.current?.close()} aria-label="Close" className="text-2xl text-muted hover:text-ink">
              ×
            </button>
          </div>
          {sent ? (
            <p className="mt-3 text-muted">
              A specialist has your question. Their written reply will appear in this chat.
            </p>
          ) : (
            <form
              action={async (fd) => {
                await requestDoctorReview(fd);
                setSent(true);
              }}
              className="mt-3 space-y-3"
            >
              <p className="text-sm text-muted">
                An oncologist reviews your case, your documents and this conversation, then replies here in writing.
                Reviews are booked separately from Plus.
              </p>
              {conversationId && <input type="hidden" name="conversationId" value={conversationId} />}
              <textarea
                name="question"
                required
                minLength={5}
                rows={4}
                placeholder="What would you like the specialist to look at?"
                className="w-full rounded-xl border border-line bg-white p-3 outline-none focus:border-clay"
              />
              <button className="w-full rounded-xl bg-clay px-4 py-2.5 font-medium text-white hover:opacity-90">
                Send to a specialist
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
