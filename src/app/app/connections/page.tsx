import { Suspense } from "react";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { saveSettings } from "@/app/app/actions";

const SOON = [
  { name: "WhatsApp", what: "Ask questions and get specialist replies in WhatsApp." },
  { name: "Text messages", what: "Short alerts when a specialist answers." },
  { name: "Google Calendar", what: "Appointments appear here so we can help you prepare." },
  { name: "Patient portals", what: "Bring in reports from your hospital portal automatically." },
];

async function Connections() {
  const user = await getCurrentUser();
  if (!user) return null;
  const settings = user.isAnonymous
    ? null
    : await db.query.userSettings.findFirst({ where: eq(schema.userSettings.userId, user.id) });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-8 md:px-8">
        <h1 className="font-serif text-3xl">Connections</h1>
        <p className="mt-2 text-muted">Choose how Second Look reaches you.</p>

        <section className="mt-8 rounded-2xl border border-line bg-card p-5">
          <h2 className="font-medium">Email</h2>
          {user.isAnonymous ? (
            <p className="mt-2 text-sm text-muted">
              <Link href="/sign-up" className="text-sage-dark underline">
                Create an account
              </Link>{" "}
              to get email updates.
            </p>
          ) : (
            <form action={saveSettings} className="mt-3 space-y-3">
              <p className="text-sm text-muted">Sent to {user.email}. We never put medical details in emails.</p>
              <Toggle name="emailUpdates" label="When a specialist replies" on={settings?.emailUpdates ?? true} />
              <Toggle name="productNews" label="Product news, a few times a year" on={settings?.productNews ?? false} />
              <button className="rounded-xl bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-dark">
                Save
              </button>
              <p className="text-xs text-muted">Email sending isn&apos;t switched on yet in this version; your choice is saved.</p>
            </form>
          )}
        </section>

        <h2 className="mt-10 text-xs font-medium uppercase tracking-wide text-muted">Coming soon</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {SOON.map((s) => (
            <li key={s.name} className="rounded-2xl border border-line bg-card p-4 opacity-80">
              <div className="flex items-center justify-between">
                <span className="font-medium">{s.name}</span>
                <span className="rounded-full bg-paper px-2 py-0.5 text-xs text-muted">Soon</span>
              </div>
              <p className="mt-1 text-sm text-muted">{s.what}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Toggle({ name, label, on }: { name: string; label: string; on: boolean }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line px-4 py-3">
      <span className="text-sm">{label}</span>
      <input type="checkbox" name={name} defaultChecked={on} className="peer sr-only" />
      <span className="relative h-6 w-11 rounded-full bg-line transition after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:bg-sage peer-checked:after:translate-x-5" />
    </label>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading…</div>}>
      <Connections />
    </Suspense>
  );
}
