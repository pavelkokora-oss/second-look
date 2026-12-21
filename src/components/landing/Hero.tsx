import { Container, PrimaryLink, SecondaryLink } from "./ui";

function ChatMock() {
  return (
    <figure className="relative mx-auto w-full max-w-md">
      <div className="rounded-2xl border border-line bg-card p-4 shadow-[0_1px_0_rgba(0,0,0,0.02),0_20px_40px_-24px_rgba(29,42,40,0.25)] sm:p-5">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <span className="font-serif text-sm text-ink">Your case</span>
          <span className="rounded-full bg-clay-soft px-2.5 py-0.5 text-[11px] font-medium text-clay">Example</span>
        </div>

        <div className="mt-4 flex justify-end">
          <div className="max-w-[85%] space-y-2 rounded-2xl rounded-br-md bg-sage-soft px-4 py-3 text-sm text-ink">
            <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-clay" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M7 3h7l4 4v14H7z" />
                <path d="M14 3v4h4" />
              </svg>
              Pathology report.pdf
            </span>
            <p>What does &ldquo;margins clear&rdquo; mean in this report?</p>
          </div>
        </div>

        <div className="mt-3 flex">
          <div className="max-w-[90%] rounded-2xl rounded-bl-md border border-line bg-paper px-4 py-3 text-sm leading-6 text-ink">
            <p>
              It means the edges of the removed tissue were checked under a microscope and no cancer cells were found
              at those edges. This is usually a good sign that the tumour was removed in full.
            </p>
            <p className="mt-2 text-muted">A question you could bring to your next visit:</p>
            <p className="mt-1 rounded-lg bg-card px-3 py-2 text-[13px] text-ink">
              &ldquo;How wide were the margins, and does that change whether I need further treatment?&rdquo;
            </p>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted">Illustration only. Not a real patient conversation.</figcaption>
    </figure>
  );
}

export function Hero() {
  return (
    <section className="pt-14 pb-20 sm:pt-20 sm:pb-28">
      <Container className="grid items-center gap-14 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-sage" />
            For people with cancer and those caring for them
          </p>
          <h1 className="mt-6 font-serif text-4xl leading-[1.1] text-ink sm:text-5xl lg:text-[3.5rem]">
            Make sense of your reports. Walk into your next appointment ready.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
            Upload pathology, imaging and lab results. Second Look explains them in plain language, keeps track of your
            case over time, and helps you write down the questions that matter before you see your oncologist.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <PrimaryLink href="/app" className="px-6 py-3 text-base">
              Start free
            </PrimaryLink>
            <SecondaryLink href="#how-it-works" className="px-6 py-3 text-base">
              See how it works
            </SecondaryLink>
          </div>
          <p className="mt-4 text-sm text-muted">No card needed to try it. Information and preparation, not a diagnosis.</p>
        </div>
        <ChatMock />
      </Container>
    </section>
  );
}
