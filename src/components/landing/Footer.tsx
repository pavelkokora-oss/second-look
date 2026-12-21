import Link from "next/link";
import { Container, Wordmark } from "./ui";

export async function Footer() {
  "use cache";
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-card py-10">
      <Container className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Wordmark className="text-lg" />
          <p className="mt-2 text-sm text-muted">Information, not a diagnosis.</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
          <a href="#pricing" className="hover:text-ink">
            Pricing
          </a>
          <a href="#faq" className="hover:text-ink">
            FAQ
          </a>
          <Link href="/sign-in" className="hover:text-ink">
            Sign in
          </Link>
          <span>© {year} Second Look</span>
        </div>
      </Container>
    </footer>
  );
}
