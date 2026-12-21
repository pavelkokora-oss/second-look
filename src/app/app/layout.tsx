import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { FREE_MESSAGES_PER_MONTH, getOrCreateCase, listConversations, messagesThisMonth } from "@/lib/cases";
import { GuestStart } from "@/components/guest-start";
import { PaywallProvider } from "@/components/paywall";
import { MobileNav, Sidebar } from "@/components/app/sidebar";

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) return <GuestStart />;
  if (user.role === "doctor") redirect("/doctor");

  const c = await getOrCreateCase(user.id);
  const [conversations, used] = await Promise.all([listConversations(c.id), messagesThisMonth(c.id)]);
  const guest = Boolean(user.isAnonymous);

  return (
    <PaywallProvider guest={guest}>
      <div className="flex h-dvh">
        <Sidebar
          conversations={conversations}
          user={{ name: user.name, isAnonymous: guest, plan: user.plan }}
          used={used}
          limit={FREE_MESSAGES_PER_MONTH}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileNav guest={guest} />
          {children}
        </div>
      </div>
    </PaywallProvider>
  );
}

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading…</div>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
