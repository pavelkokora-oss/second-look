"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Doc = { id: string; fileName: string; mimeType: string; size: number; createdAt: string };

const fmtSize = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

/** Searchable list of uploaded records with upload and delete. */
export function RecordsList({ docs }: { docs: Doc[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const shown = docs.filter((d) => d.fileName.toLowerCase().includes(q.trim().toLowerCase()));

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    setBusy(true);
    setError(null);
    for (const file of Array.from(list)) {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      if (!res.ok) setError((await res.json().catch(() => ({}))).error ?? "Upload failed");
    }
    setBusy(false);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  async function remove(d: Doc) {
    if (!confirm(`Delete ${d.fileName}? This can't be undone.`)) return;
    await fetch(`/api/documents/${d.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search records"
          className="min-w-0 flex-1 rounded-xl border border-line bg-white px-4 py-2.5 outline-none focus:border-sage"
        />
        <input
          ref={input}
          type="file"
          multiple
          accept="application/pdf,image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => upload(e.target.files)}
        />
        <button
          onClick={() => input.current?.click()}
          disabled={busy}
          className="rounded-xl bg-sage px-4 py-2.5 font-medium text-white hover:bg-sage-dark disabled:opacity-60"
        >
          {busy ? "Uploading…" : "+ Add a file"}
        </button>
      </div>
      {error && <p className="mt-3 rounded-xl bg-clay-soft px-4 py-2 text-sm text-clay">{error}</p>}

      {docs.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line p-10 text-center text-muted">
          No records yet. Add a pathology, imaging or lab report, or attach one in a chat.
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-line rounded-2xl border border-line bg-card">
          {shown.map((d) => (
            <li key={d.id} className="flex items-center gap-4 px-4 py-3">
              <span className="rounded-lg bg-sage-soft px-2 py-1 text-xs font-medium text-sage-dark">
                {d.mimeType === "application/pdf" ? "PDF" : "IMG"}
              </span>
              <a href={`/api/documents/${d.id}`} target="_blank" className="min-w-0 flex-1 truncate hover:underline">
                {d.fileName}
              </a>
              <span className="hidden text-sm text-muted sm:inline">
                {new Date(d.createdAt).toLocaleDateString()} · {fmtSize(d.size)}
              </span>
              <button onClick={() => remove(d)} className="text-sm text-muted hover:text-clay">
                Delete
              </button>
            </li>
          ))}
          {shown.length === 0 && <li className="px-4 py-6 text-center text-muted">Nothing matches “{q}”.</li>}
        </ul>
      )}
    </div>
  );
}
