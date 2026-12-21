import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";

async function AuthPage() {
  const user = await getCurrentUser();
  if (user && !user.isAnonymous) redirect("/app");
  return <AuthForm mode="sign-in" guest={Boolean(user?.isAnonymous)} />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading…</div>}>
      <AuthPage />
    </Suspense>
  );
}
