"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function AuthForm({ mode, guest = false }: { mode: "sign-in" | "sign-up"; guest?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    const res =
      mode === "sign-up"
        ? await authClient.signUp.email({ name: String(f.get("name")), email, password })
        : await authClient.signIn.email({ email, password });
    setPending(false);
    if (res.error) {
      setError(res.error.message ?? "Something went wrong");
      return;
    }
    router.push("/app");
    router.refresh();
  }

  const input =
    "w-full rounded-xl border border-line bg-white px-4 py-3 text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage-soft";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-serif text-2xl text-ink">
          Second Look
        </Link>
        <h1 className="mt-8 font-serif text-3xl">
          {mode === "sign-up" ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-2 text-muted">
          {guest
            ? "Your current chats and documents will be saved to this account."
            : mode === "sign-up"
              ? "Your documents and conversations stay private to you."
              : "Sign in to continue with your case."}
        </p>
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          {mode === "sign-up" && (
            <label className="block">
              <span className="mb-1 block text-sm text-muted">First name</span>
              <input name="name" required autoComplete="given-name" className={input} />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Email</span>
            <input name="email" type="email" required autoComplete="email" className={input} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Password</span>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
              className={input}
            />
          </label>
          {error && <p className="rounded-xl bg-clay-soft px-4 py-3 text-sm text-clay">{error}</p>}
          <button
            disabled={pending}
            className="w-full rounded-xl bg-sage px-4 py-3 font-medium text-white transition hover:bg-sage-dark disabled:opacity-60"
          >
            {pending ? "Please wait…" : mode === "sign-up" ? "Create account" : "Sign in"}
          </button>
        </form>
        {!guest && (
          <Link
            href="/app"
            className="mt-4 block w-full rounded-xl border border-line px-4 py-3 text-center font-medium text-ink hover:border-sage"
          >
            Continue without an account
          </Link>
        )}
        <p className="mt-6 text-sm text-muted">
          {mode === "sign-up" ? (
            <>
              Already have an account? <Link href="/sign-in" className="text-sage underline">Sign in</Link>
            </>
          ) : (
            <>
              New here? <Link href="/sign-up" className="text-sage underline">Create an account</Link>
            </>
          )}
        </p>
      </div>
    </main>
  );
}
