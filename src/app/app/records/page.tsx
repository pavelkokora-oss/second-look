import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getOrCreateCase, listDocuments, parseProfile } from "@/lib/cases";
import { RecordsList } from "@/components/records-list";
import { CasePanel } from "@/components/case-panel";

async function Records() {
  const user = await getCurrentUser();
  if (!user) return null;
  const c = await getOrCreateCase(user.id);
  const docs = await listDocuments(c.id);
  const profile = parseProfile(c.profile);
  const facts =
    (profile.diagnosis ? 1 : 0) +
    (profile.stage ? 1 : 0) +
    (profile.biomarkers?.length ?? 0) +
    (profile.key_findings?.length ?? 0) +
    (profile.treatments?.length ?? 0);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl px-4 py-8 md:px-8">
        <h1 className="font-serif text-3xl">My health records</h1>
        <p className="mt-2 text-muted">
          Everything you&apos;ve shared, and what Second Look has learned about your case from it.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Counter n={docs.length} label="Your uploads" />
          <Counter n={facts} label="Facts saved from your documents" />
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_18rem]">
          <RecordsList
            docs={docs
              .slice()
              .reverse()
              .map((d) => ({ ...d, createdAt: d.createdAt.toISOString() }))}
          />
          <div className="rounded-2xl border border-line bg-card p-5">
            <CasePanel profile={profile} documents={[]} showDocuments={false} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Counter({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <p className="font-serif text-3xl">{n}</p>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading…</div>}>
      <Records />
    </Suspense>
  );
}
