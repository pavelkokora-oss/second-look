import { Suspense } from "react";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const URGENCY = { urgent: "bg-clay text-white", soon: "bg-clay-soft text-clay", routine: "bg-sage-soft text-sage-dark" };

async function DoctorQueue() {
  const rows = await db
    .select({
      id: schema.doctorReviews.id,
      caseId: schema.doctorReviews.caseId,
      question: schema.doctorReviews.question,
      urgency: schema.doctorReviews.urgency,
      status: schema.doctorReviews.status,
      createdAt: schema.doctorReviews.createdAt,
      patient: schema.user.name,
    })
    .from(schema.doctorReviews)
    .innerJoin(schema.cases, eq(schema.cases.id, schema.doctorReviews.caseId))
    .innerJoin(schema.user, eq(schema.user.id, schema.cases.userId))
    .orderBy(desc(schema.doctorReviews.createdAt));

  const open = rows.filter((r) => r.status === "open");
  const done = rows.filter((r) => r.status !== "open").slice(0, 20);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-serif text-3xl">Review queue</h1>
      <p className="mt-1 text-muted">{open.length} open request{open.length === 1 ? "" : "s"}</p>
      <ul className="mt-6 space-y-3">
        {open.length === 0 && <li className="text-muted">Nothing waiting. New requests appear here.</li>}
        {open.map((r) => (
          <li key={r.id}>
            <Link
              href={`/doctor/case/${r.caseId}`}
              className="block rounded-2xl border border-line bg-card p-5 hover:border-sage"
            >
              <div className="flex items-center gap-3 text-sm">
                <span className={`rounded-full px-2 py-0.5 text-xs ${URGENCY[r.urgency as keyof typeof URGENCY]}`}>
                  {r.urgency}
                </span>
                <span className="font-medium">{r.patient}</span>
                <span className="ml-auto text-muted">{r.createdAt.toLocaleString("en-GB")}</span>
              </div>
              <p className="mt-2">{r.question}</p>
            </Link>
          </li>
        ))}
      </ul>
      {done.length > 0 && (
        <>
          <h2 className="mt-12 font-serif text-xl">Recently answered</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {done.map((r) => (
              <li key={r.id}>
                <Link href={`/doctor/case/${r.caseId}`} className="text-sage hover:underline">
                  {r.patient}
                </Link>{" "}
                <span className="text-muted">· {r.question.slice(0, 90)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading queue…</div>}>
      <DoctorQueue />
    </Suspense>
  );
}
