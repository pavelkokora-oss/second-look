import { Container } from "./ui";

export function SafetyNote() {
  return (
    <section className="py-16 sm:py-20">
      <Container>
        <div className="flex flex-col gap-4 rounded-2xl border border-clay/30 bg-clay-soft p-6 sm:flex-row sm:items-start sm:gap-5 sm:p-8">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-7 w-7 flex-none text-clay" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5M12 16.5v.01" />
          </svg>
          <div>
            <h2 className="font-serif text-xl text-ink">Second Look does not replace your care team</h2>
            <p className="mt-2 leading-7 text-ink/80">
              It helps you understand information and prepare for conversations. Decisions about diagnosis and
              treatment belong with the doctors who know you and can examine you. If you have a medical emergency,
              call your local emergency number right away.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
