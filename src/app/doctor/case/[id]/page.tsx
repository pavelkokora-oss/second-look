import { Suspense } from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { parseProfile } from "@/lib/cases";
import { loadChat } from "@/lib/chat-view";
import { CasePanel } from "@/components/case-panel";
import { replyToCase } from "../../actions";

async function DoctorCase({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const c = await db.query.cases.findFirst({ where: eq(schema.cases.id, id) });
  if (!c || !user) notFound();
  const patient = await db.query.user.findFirst({ where: eq(schema.user.id, c.userId) });
  const reviews = await db.query.doctorReviews.findMany({ where: eq(schema.doctorReviews.caseId, id) });
  // A case is shared with doctors only once a review has been requested.
  if (reviews.length === 0) notFound();
  const { messages, documents } = await loadChat(id);

  await db.insert(schema.auditLog).values({
    id: crypto.randomUUID(),
    actorId: user.id,
    action: "view_case",
    caseId: id,
  });

  const open = reviews.filter((r) => r.status === "open");

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0">
        <h1 className="font-serif text-3xl">{patient?.name ?? "Patient"}</h1>
        {open.map((r) => (
          <div key={r.id} className="mt-4 rounded-2xl border border-clay/40 bg-clay-soft p-4 text-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-clay">Question for you · {r.urgency}</p>
            <p className="mt-1">{r.question}</p>
          </div>
        ))}
        <section className="mt-8 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl border p-4 text-sm ${m.role === "user" ? "border-sage/30 bg-sage-soft" : m.role === "doctor" ? "border-clay/40 bg-clay-soft" : "border-line bg-card"}`}
            >
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
                {m.role === "user" ? "Patient" : m.role === "doctor" ? `Dr. ${m.authorName ?? ""}` : "Assistant"}
              </p>
              {m.documents.map((d) => (
                <a key={d.id} href={`/api/documents/${d.id}`} target="_blank" className="mr-2 text-sage underline">
                  {d.fileName}
                </a>
              ))}
              <div className="prose-chat">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
              </div>
            </div>
          ))}
        </section>
        <form action={replyToCase.bind(null, id)} className="mt-8">
          <label className="block text-sm text-muted" htmlFor="reply">
            Your reply appears in the patient&apos;s chat and closes open requests.
          </label>
          <textarea
            id="reply"
            name="reply"
            required
            rows={6}
            className="mt-2 w-full rounded-xl border border-line bg-white p-4 outline-none focus:border-sage"
          />
          <button className="mt-3 rounded-xl bg-sage px-5 py-3 font-medium text-white hover:bg-sage-dark">
            Send reply
          </button>
        </form>
      </div>
      <aside className="rounded-2xl border border-line bg-card p-6">
        <CasePanel profile={parseProfile(c.profile)} documents={documents} />
      </aside>
    </main>
  );
}

export default function Page({ params }: PageProps<"/doctor/case/[id]">) {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading case…</div>}>
      <DoctorCase params={params} />
    </Suspense>
  );
}
