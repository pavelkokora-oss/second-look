import { CheckIcon } from "./icons";
import { Container, PrimaryLink, SecondaryLink, SectionHeading } from "./ui";

const plans = [
  {
    name: "Free",
    price: "€0",
    period: "",
    blurb: "Try it with your own documents.",
    items: ["A limited number of messages each month", "Plain-language document explanations", "Case memory across conversations"],
    cta: "Start free",
    featured: false,
  },
  {
    name: "Plus",
    price: "€59",
    period: "/ month",
    blurb: "For ongoing treatment and frequent new results.",
    items: [
      "Unlimited conversations",
      "Clinical trial search on ClinicalTrials.gov",
      "Priority responses",
      "Everything in Free",
    ],
    cta: "Choose Plus",
    featured: true,
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-20 border-y border-line bg-card py-20 sm:py-24">
      <Container>
        <SectionHeading eyebrow="Pricing" title="Start free, upgrade if it helps" />
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:max-w-4xl">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col rounded-2xl border p-7 ${
                plan.featured ? "border-sage bg-paper ring-1 ring-sage" : "border-line bg-paper"
              }`}
            >
              <div className="flex items-baseline justify-between">
                <h3 className="font-serif text-2xl text-ink">{plan.name}</h3>
                {plan.featured ? (
                  <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-xs font-medium text-sage">Most complete</span>
                ) : null}
              </div>
              <p className="mt-4">
                <span className="font-serif text-4xl text-ink">{plan.price}</span>
                <span className="ml-1 text-muted">{plan.period}</span>
              </p>
              <p className="mt-2 text-muted">{plan.blurb}</p>
              <ul className="mt-6 flex-1 space-y-3 text-sm text-ink">
                {plan.items.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <CheckIcon />
                    {item}
                  </li>
                ))}
              </ul>
              {plan.featured ? (
                <PrimaryLink href="/app" className="mt-8">
                  {plan.cta}
                </PrimaryLink>
              ) : (
                <SecondaryLink href="/app" className="mt-8">
                  {plan.cta}
                </SecondaryLink>
              )}
            </div>
          ))}
        </div>
        <p className="mt-8 max-w-4xl rounded-2xl border border-dashed border-line px-5 py-4 text-sm text-muted">
          <span className="font-medium text-ink">Specialist written review:</span> from €350 per case, booked separately.
        </p>
      </Container>
    </section>
  );
}
