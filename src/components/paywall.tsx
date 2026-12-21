"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Ctx = { open: () => void; guest: boolean };
const PaywallContext = createContext<Ctx>({ open: () => {}, guest: false });
export const usePaywall = () => useContext(PaywallContext);

const PLANS = {
  annual: { label: "Yearly", price: "€490", per: "/ year", note: "About €41 a month, two months free" },
  monthly: { label: "Monthly", price: "€59", per: "/ month", note: "Cancel any time" },
} as const;

const FEATURES = [
  "Unlimited questions about your documents",
  "Every report kept and summarised in one place",
  "Recruiting clinical trial search for your diagnosis",
  "Help preparing questions for each appointment",
  "Specialist written reviews, booked separately",
];

/** Wraps the app so any button can open the Plus plan window. */
export function PaywallProvider({ guest, children }: { guest: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [plan, setPlan] = useState<keyof typeof PLANS>("annual");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = () => {
    if (guest) return router.push("/sign-up");
    setError(null);
    dialog.current?.showModal();
  };

  useEffect(() => {
    const d = dialog.current;
    const onClick = (e: MouseEvent) => e.target === d && d?.close();
    d?.addEventListener("click", onClick);
    return () => d?.removeEventListener("click", onClick);
  }, []);

  async function checkout() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/billing/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (data.url) window.location.href = data.url;
    else setError(data.error ?? "Could not start checkout");
  }

  return (
    <PaywallContext.Provider value={{ open, guest }}>
      {children}
      <dialog
        ref={dialog}
        className="m-auto w-[min(100%-2rem,30rem)] rounded-3xl border border-line bg-card p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="p-6 md:p-8">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-sage">Second Look Plus</p>
              <h2 className="mt-1 font-serif text-3xl">Keep going with your case</h2>
            </div>
            <button onClick={() => dialog.current?.close()} aria-label="Close" className="text-2xl text-muted hover:text-ink">
              ×
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            {(Object.keys(PLANS) as (keyof typeof PLANS)[]).map((k) => (
              <button
                key={k}
                onClick={() => setPlan(k)}
                className={`rounded-2xl border p-4 text-left transition ${plan === k ? "border-sage bg-sage-soft" : "border-line hover:border-sage/50"}`}
              >
                <span className="text-sm text-muted">{PLANS[k].label}</span>
                <span className="mt-1 block">
                  <span className="font-serif text-2xl">{PLANS[k].price}</span>
                  <span className="text-sm text-muted"> {PLANS[k].per}</span>
                </span>
                <span className="mt-1 block text-xs text-muted">{PLANS[k].note}</span>
              </button>
            ))}
          </div>

          <ul className="mt-6 space-y-2 text-sm">
            {FEATURES.map((f) => (
              <li key={f} className="flex gap-2">
                <span className="text-sage">✓</span>
                {f}
              </li>
            ))}
          </ul>

          {error && <p className="mt-4 rounded-xl bg-clay-soft px-4 py-2 text-sm text-clay">{error}</p>}
          <button
            onClick={checkout}
            disabled={busy}
            className="mt-6 w-full rounded-xl bg-sage px-4 py-3 font-medium text-white hover:bg-sage-dark disabled:opacity-60"
          >
            {busy ? "Opening checkout…" : `Continue with ${PLANS[plan].label.toLowerCase()}`}
          </button>
          <p className="mt-3 text-center text-xs text-muted">Information and preparation, not a diagnosis.</p>
        </div>
      </dialog>
    </PaywallContext.Provider>
  );
}

export function UpgradeButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const { open } = usePaywall();
  return (
    <button type="button" onClick={open} className={className}>
      {children}
    </button>
  );
}
