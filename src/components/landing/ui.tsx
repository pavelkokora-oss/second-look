import Link from "next/link";
import type { ReactNode } from "react";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>;
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-sage">{eyebrow}</p>
      <h2 className="mt-3 font-serif text-3xl leading-tight text-ink sm:text-4xl">{title}</h2>
      {intro ? <p className="mt-4 text-base leading-7 text-muted sm:text-lg">{intro}</p> : null}
    </div>
  );
}

const base =
  "inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage";

export function PrimaryLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`${base} bg-sage text-white hover:bg-sage-dark ${className}`}>
      {children}
    </Link>
  );
}

export function SecondaryLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`${base} border border-line bg-card text-ink hover:border-sage hover:text-sage ${className}`}>
      {children}
    </Link>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-serif text-xl text-ink ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 text-sage" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="9" cy="12" r="6" />
        <circle cx="15" cy="12" r="6" className="text-clay" stroke="currentColor" />
      </svg>
      Second Look
    </span>
  );
}
