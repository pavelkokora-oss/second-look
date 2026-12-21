import Link from "next/link";
import { Container, PrimaryLink, Wordmark } from "./ui";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line/70 bg-paper/90 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Second Look home">
          <Wordmark />
        </Link>
        <nav className="flex items-center gap-1 text-sm sm:gap-2">
          <a href="#pricing" className="hidden rounded-full px-3 py-2 text-muted hover:text-ink sm:inline-block">
            Pricing
          </a>
          <a href="#faq" className="hidden rounded-full px-3 py-2 text-muted hover:text-ink sm:inline-block">
            FAQ
          </a>
          <Link href="/sign-in" className="rounded-full px-3 py-2 text-ink hover:text-sage">
            Sign in
          </Link>
          <PrimaryLink href="/app" className="px-4 py-2">
            Start free
          </PrimaryLink>
        </nav>
      </Container>
    </header>
  );
}
