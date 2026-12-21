import type { CaseProfile } from "@/lib/cases";

export function CasePanel({
  profile,
  documents,
  showDocuments = true,
}: {
  profile: CaseProfile;
  documents: { id: string; fileName: string; createdAt: Date }[];
  showDocuments?: boolean;
}) {
  const empty =
    !profile.diagnosis && !profile.stage && !profile.biomarkers?.length && !profile.key_findings?.length;
  return (
    <div className="space-y-6 text-sm">
      <section>
        <h3 className="font-serif text-lg">Your case</h3>
        {empty ? (
          <p className="mt-2 text-muted">
            Nothing saved yet. As you share documents, key facts are saved here so you never have to repeat them.
          </p>
        ) : (
          <dl className="mt-3 space-y-3">
            {profile.diagnosis && <Item label="Diagnosis" value={profile.diagnosis} />}
            {profile.stage && <Item label="Stage" value={profile.stage} />}
            {!!profile.biomarkers?.length && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Biomarkers</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {profile.biomarkers.map((b) => (
                    <span key={b.name} className="rounded-md bg-sage-soft px-2 py-0.5 text-sage-dark" title={b.source}>
                      {b.name}: {b.result}
                    </span>
                  ))}
                </dd>
              </div>
            )}
            <List label="Treatments" items={profile.treatments} />
            <List label="Key findings" items={profile.key_findings} />
            <List label="Open questions" items={profile.open_questions} />
          </dl>
        )}
      </section>
      {showDocuments && (
      <section>
        <h3 className="font-serif text-lg">Documents</h3>
        {documents.length === 0 ? (
          <p className="mt-2 text-muted">No documents yet.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {documents.map((d) => (
              <li key={d.id}>
                <a href={`/api/documents/${d.id}`} target="_blank" className="text-sage hover:underline">
                  {d.fileName}
                </a>
                <span className="ml-2 text-xs text-muted">{d.createdAt.toLocaleDateString("en-GB")}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      )}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}

function List({ label, items }: { label: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </dd>
    </div>
  );
}
