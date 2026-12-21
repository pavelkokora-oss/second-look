import type { ReactNode } from "react";
import { DnaIcon, DoctorIcon, DocumentIcon, MemoryIcon, SearchIcon, ShieldIcon } from "./icons";
import { Container, SectionHeading } from "./ui";

const features: { icon: ReactNode; title: string; body: string }[] = [
  {
    icon: <DocumentIcon />,
    title: "Document explanations",
    body: "Pathology, scans and blood tests, translated from medical shorthand into language you can follow and share with family.",
  },
  {
    icon: <DnaIcon />,
    title: "Biomarkers in context",
    body: "What markers such as HER2, PD-L1 or EGFR mean in general, and which questions they raise about treatment options.",
  },
  {
    icon: <MemoryIcon />,
    title: "Case memory",
    body: "Your reports and conversations stay together, so you don't have to retell your story each time something new arrives.",
  },
  {
    icon: <SearchIcon />,
    title: "Clinical trial search",
    body: "Searches recruiting studies on ClinicalTrials.gov using your diagnosis and location, with the eligibility points to check with your team.",
  },
  {
    icon: <DoctorIcon />,
    title: "Doctor review",
    body: "When you want a professional opinion, a licensed oncologist on the platform reads your case and replies in writing.",
  },
  {
    icon: <ShieldIcon />,
    title: "Privacy by default",
    body: "Names and ID numbers are stripped from what you type. For uploads, we ask you to cover them before sending.",
  },
];

export function Features() {
  return (
    <section className="py-20 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="What it does"
          title="A calm place to work through your case"
          intro="Built for the weeks between appointments, when new results arrive and questions pile up."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <article key={f.title} className="rounded-2xl border border-line bg-card p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sage-soft text-sage">
                {f.icon}
              </span>
              <h3 className="mt-5 text-lg font-medium text-ink">{f.title}</h3>
              <p className="mt-2 leading-7 text-muted">{f.body}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
