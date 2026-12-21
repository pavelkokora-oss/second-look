import { Container, SectionHeading } from "./ui";

const steps = [
  {
    title: "Upload your documents",
    body: "Add pathology, imaging or lab reports as PDFs or photos. Hide your name and ID numbers before you upload.",
  },
  {
    title: "Get a clear explanation",
    body: "Each term is explained in everyday words, along with a short list of questions worth asking your oncologist.",
  },
  {
    title: "Ask a specialist when you need one",
    body: "If you want a medical opinion, send your case to a licensed oncologist on the platform for a written review.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-y border-line bg-card py-20 sm:py-24">
      <Container>
        <SectionHeading eyebrow="How it works" title="Three steps, at your own pace" />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="relative rounded-2xl border border-line bg-paper p-6">
              <span className="font-serif text-4xl text-clay">{i + 1}</span>
              <h3 className="mt-4 text-lg font-medium text-ink">{step.title}</h3>
              <p className="mt-2 leading-7 text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
