"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Link from "next/link";
import { UpgradeButton } from "@/components/paywall";
import { AskSpecialist } from "@/components/ask-specialist";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "doctor";
  content: string;
  authorName?: string | null;
  documents: { id: string; fileName: string }[];
  /** Assistant work log and duration, shown as "Worked for Ns". */
  steps?: string[];
  seconds?: number | null;
};

type Pending = { id: string; fileName: string; uploading: boolean; error?: string };

export function Chat({
  initial,
  demo,
  conversationId,
  title,
  remaining,
  guest,
  reviewOpen,
}: {
  initial: ChatMessage[];
  demo: boolean;
  conversationId: string | null;
  title?: string;
  /** Free messages left this month; null on Plus. */
  remaining: number | null;
  guest: boolean;
  reviewOpen: boolean;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>(initial);
  const [left, setLeft] = useState(remaining);
  const [limitHit, setLimitHit] = useState(remaining === 0);
  const [steps, setSteps] = useState<string[]>([]);
  const convRef = useRef(conversationId);
  const [input, setInput] = useState("");
  const [files, setFiles] = useState<Pending[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  async function upload(list: FileList | null) {
    if (!list) return;
    for (const file of Array.from(list)) {
      const tmp = crypto.randomUUID();
      setFiles((f) => [...f, { id: tmp, fileName: file.name, uploading: true }]);
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      const data = await res.json();
      setFiles((f) =>
        f.map((p) =>
          p.id !== tmp
            ? p
            : res.ok
              ? { id: data.id, fileName: data.fileName, uploading: false }
              : { ...p, uploading: false, error: data.error ?? "Upload failed" },
        ),
      );
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const ready = files.filter((f) => !f.uploading && !f.error);
    if (busy || (!input.trim() && ready.length === 0) || files.some((f) => f.uploading)) return;
    if (left === 0) {
      setLimitHit(true);
      return;
    }
    setError(null);
    setBusy(true);
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: input,
      documents: ready.map(({ id, fileName }) => ({ id, fileName })),
    };
    const replyId = crypto.randomUUID();
    setMessages((m) => [...m, userMsg, { id: replyId, role: "assistant", content: "", documents: [] }]);
    setInput("");
    setFiles([]);
    setStatus(ready.length ? "Reading your documents" : "Thinking");
    const started = Date.now();
    const log: string[] = ready.length ? ["Reading your documents"] : [];
    setSteps(log);
    let ok = false;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg.content,
          documentIds: userMsg.documents.map((d) => d.id),
          conversationId: convRef.current,
        }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        if (data.limit) {
          setLimitHit(true);
          setLeft(0);
          setMessages((m) => m.filter((x) => x.id !== userMsg.id));
          setInput(userMsg.content);
          return;
        }
        throw new Error(data.error ?? "Request failed");
      }
      if (left !== null) setLeft(left - 1);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === "text") {
            setStatus(null);
            setMessages((m) => m.map((x) => (x.id === replyId ? { ...x, content: x.content + ev.delta } : x)));
          } else if (ev.type === "tool") {
            setStatus(ev.label);
            if (log.at(-1) !== ev.label) log.push(ev.label);
            setSteps([...log]);
          } else if (ev.type === "conversation") {
            convRef.current = ev.id;
          } else if (ev.type === "done") {
            ok = true;
          } else if (ev.type === "error") {
            setError(ev.message);
          }
        }
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      const seconds = Math.max(1, Math.round((Date.now() - started) / 1000));
      setBusy(false);
      setStatus(null);
      setSteps([]);
      setMessages((m) =>
        m
          .filter((x) => !(x.id === replyId && !x.content))
          .map((x) => (x.id === replyId ? { ...x, steps: [...log], seconds } : x)),
      );
      // A new chat gets its own address; either way the sidebar list is refreshed.
      // The layout (sidebar list, message counter) is only re-fetched on refresh.
      if (ok && !conversationId && convRef.current) router.replace(`/app/c/${convRef.current}`);
      router.refresh();
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {title && (
        <div className="hidden border-b border-line px-8 py-3 md:block">
          <h1 className="truncate text-sm font-medium">{title}</h1>
        </div>
      )}
      {guest && (
        <div className="border-b border-line bg-sage-soft px-4 py-2 text-sm text-sage-dark md:px-8">
          You&apos;re using Second Look as a guest.{" "}
          <Link href="/sign-up" className="underline">
            Create an account
          </Link>{" "}
          to keep your chats and documents.
        </div>
      )}
      {demo && (
        <div className="mx-4 mt-4 rounded-xl bg-clay-soft px-4 py-2 text-sm text-clay md:mx-8">
          Demo mode: Claude is not connected yet, so replies are placeholders.
        </div>
      )}
      <div className="flex-1 space-y-6 overflow-y-auto px-4 py-6 md:px-8">
        {messages.length === 0 && (
          <div className="mx-auto max-w-xl pt-10 text-center">
            <h2 className="font-serif text-3xl">Where would you like to start?</h2>
            <p className="mt-3 text-muted">
              Upload a pathology, imaging or lab report, or ask a question in your own words.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {[
                "Explain my pathology report in plain language",
                "What questions should I ask at my next appointment?",
                "Are there recruiting clinical trials for my diagnosis?",
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="rounded-full border border-line bg-card px-4 py-2 text-sm hover:border-sage"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <Bubble key={m.id} m={m} />
        ))}
        {status && (
          <div className="max-w-[80%] rounded-2xl border border-line bg-card px-4 py-3 text-sm text-muted">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-sage" />
              {status}…
            </div>
            {steps.length > 1 && (
              <ul className="mt-2 space-y-1 pl-4 text-xs">
                {steps.slice(0, -1).map((s, i) => (
                  <li key={i}>✓ {s}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {error && <p className="rounded-xl bg-clay-soft px-4 py-3 text-sm text-clay">{error}</p>}
        <div ref={bottom} />
      </div>

      {limitHit && (
        <div className="mx-4 mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage/30 bg-sage-soft px-4 py-3 text-sm md:mx-8">
          <span className="text-sage-dark">
            You&apos;ve used your 10 free messages this month.{" "}
            {guest ? "Create an account and upgrade to keep going." : "Upgrade to Plus to keep going."}
          </span>
          <UpgradeButton className="rounded-full bg-sage px-4 py-1.5 font-medium text-white hover:bg-sage-dark">
            {guest ? "Create an account" : "See plans"}
          </UpgradeButton>
        </div>
      )}
      <div className="border-t border-line bg-card px-4 py-4 md:px-8">
      <form onSubmit={send}>
        {files.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {files.map((f) => (
              <span
                key={f.id}
                className={`flex items-center gap-2 rounded-lg px-3 py-1 text-sm ${f.error ? "bg-clay-soft text-clay" : "bg-sage-soft text-sage-dark"}`}
              >
                {f.uploading ? "Uploading " : ""}
                {f.fileName}
                {f.error ? ` (${f.error})` : ""}
                <button
                  type="button"
                  aria-label={`Remove ${f.fileName}`}
                  onClick={() => setFiles((x) => x.filter((p) => p.id !== f.id))}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <input
            ref={fileInput}
            type="file"
            multiple
            accept="application/pdf,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => upload(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="rounded-xl border border-line px-3 py-3 text-sm text-muted hover:border-sage hover:text-ink"
            title="Attach PDF or image"
          >
            Attach
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            placeholder="Ask about your documents, results or next steps…"
            className="max-h-40 min-h-12 flex-1 resize-none rounded-xl border border-line bg-white px-4 py-3 outline-none focus:border-sage"
          />
          <button
            disabled={busy}
            className="rounded-xl bg-sage px-5 py-3 font-medium text-white hover:bg-sage-dark disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <AskSpecialist conversationId={conversationId} alreadyOpen={reviewOpen} />
          {left !== null && (
            <span className="text-xs text-muted">
              {left} of 10 free messages left this month
            </span>
          )}
        </div>
        <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-xs text-muted">
          Second Look gives information, not a diagnosis. Hide names and ID numbers on documents before
          uploading. In an emergency, call your local emergency number.
        </p>
      </div>
    </div>
  );
}

function Bubble({ m }: { m: ChatMessage }) {
  if (m.role === "user") {
    return (
      <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-sage px-4 py-3 text-white md:max-w-[70%]">
        {m.documents.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {m.documents.map((d) => (
              <a
                key={d.id}
                href={`/api/documents/${d.id}`}
                target="_blank"
                className="rounded-md bg-white/15 px-2 py-1 text-xs underline-offset-2 hover:underline"
              >
                {d.fileName}
              </a>
            ))}
          </div>
        )}
        {m.content && <p className="whitespace-pre-wrap">{m.content}</p>}
      </div>
    );
  }
  const doctor = m.role === "doctor";
  return (
    <div
      className={`max-w-[95%] rounded-2xl rounded-bl-md border px-5 py-4 md:max-w-[80%] ${doctor ? "border-clay/40 bg-clay-soft" : "border-line bg-card"}`}
    >
      <p className={`mb-2 text-xs font-medium uppercase tracking-wide ${doctor ? "text-clay" : "text-sage"}`}>
        {doctor ? `Dr. ${m.authorName ?? ""} · specialist review` : "Second Look"}
      </p>
      {!doctor && !!m.seconds && (
        <details className="group mb-3 text-sm text-muted">
          <summary className="cursor-pointer list-none select-none hover:text-ink">
            <span className="inline-block transition group-open:rotate-90">›</span> Worked for {m.seconds}s
          </summary>
          <ul className="mt-2 space-y-1 border-l border-line pl-4 text-xs">
            {(m.steps?.length ? m.steps : ["Answered from the conversation"]).map((s, i) => (
              <li key={i}>✓ {s}</li>
            ))}
          </ul>
        </details>
      )}
      <div className="prose-chat">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
      </div>
    </div>
  );
}
