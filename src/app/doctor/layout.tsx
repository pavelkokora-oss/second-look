import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";

async function DoctorShell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.role !== "doctor") redirect("/app");
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-line bg-card px-4 py-3 md:px-8">
        <Link href="/doctor" className="font-serif text-xl">
          Second Look <span className="text-sm text-clay">· doctors</span>
        </Link>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted">Dr. {user.name}</span>
          <SignOutButton />
        </div>
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}

export default function DoctorLayout({ children }: LayoutProps<"/doctor">) {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading…</div>}>
      <DoctorShell>{children}</DoctorShell>
    </Suspense>
  );
}
