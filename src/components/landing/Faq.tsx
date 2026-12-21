import { Container, SectionHeading } from "./ui";

const faqs = [
  {
    q: "Is this a diagnosis?",
    a: "No. Second Look explains what your documents say and helps you prepare questions. It does not diagnose, prescribe or recommend a treatment. Your oncologist and care team make those decisions with you.",
  },
  {
    q: "Who are the doctors?",
    a: "Written reviews are done by licensed oncologists who have joined the platform. They review your documents and questions and reply in writing; they do not replace your treating oncologist.",
  },
  {
    q: "What happens to my documents?",
    a: "They are stored with your case so the assistant can refer back to them, and they are processed by an AI model to produce explanations. Names and ID numbers are removed from what you type; please cover them on files before uploading. Documents are shared with a doctor only when you request a review.",
  },
  {
    q: "Which languages are supported?",
    a: "The site is in English. You can write to the assistant in other languages and it will usually reply in the same one, but medical terms may be less precise outside English, so check anything important with your care team.",
  },
  {
    q: "Can I delete my data?",
    a: "Yes. You can delete individual documents, or your whole account and case, whenever you choose.",
  },
  {
    q: "What does it cost?",
    a: "There is a free plan with a monthly message limit, and Plus at €59 per month with unlimited conversations and trial search. A specialist written review is booked separately and starts at €350 per case.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 py-20 sm:py-24">
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeading eyebrow="FAQ" title="Honest answers" intro="If something is not covered here, ask us after signing in." />
        <div className="divide-y divide-line rounded-2xl border border-line bg-card">
          {faqs.map((item) => (
            <details key={item.q} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-medium text-ink [&::-webkit-details-marker]:hidden">
                {item.q}
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 flex-none items-center justify-center rounded-full border border-line text-muted transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 leading-7 text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
