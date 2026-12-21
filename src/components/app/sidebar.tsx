import Link from "next/link";
import { NavLink } from "./nav-link";
import { UpgradeButton } from "@/components/paywall";
import { SignOutButton } from "@/components/sign-out-button";

type Conv = { id: string; title: string; updatedAt: Date };

/** Today / Yesterday / Previous 7 days / Older, newest first. */
function group(convs: Conv[]) {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const today = day(new Date());
  const DAY = 86_400_000;
  const groups: [string, Conv[]][] = [
    ["Today", []],
    ["Yesterday", []],
    ["Previous 7 days", []],
    ["Older", []],
  ];
  for (const c of convs) {
    const diff = (today - day(c.updatedAt)) / DAY;
    groups[diff <= 0 ? 0 : diff <= 1 ? 1 : diff <= 7 ? 2 : 3][1].push(c);
  }
  return groups.filter(([, list]) => list.length > 0);
}

export function Sidebar({
  conversations,
  user,
  used,
  limit,
}: {
  conversations: Conv[];
  user: { name: string; isAnonymous: boolean; plan: string };
  used: number;
  limit: number;
}) {
  const free = user.plan !== "plus";
  return (
    <aside className="hidden w-72 shrink-0 flex-col border-r border-line bg-card md:flex">
      <div className="px-5 pb-3 pt-5">
        <Link href="/" className="font-serif text-xl">
          Second Look
        </Link>
      </div>
      <nav className="space-y-0.5 px-3">
        <Link
          href="/app"
          className="mb-2 flex items-center justify-center gap-2 rounded-xl bg-sage px-3 py-2.5 text-sm font-medium text-white hover:bg-sage-dark"
        >
          <span className="text-lg leading-none">+</span> New chat
        </Link>
        <NavLink href="/app/records">
          <Icon d="M7 3h7l5 5v13H7zM14 3v5h5" /> My health records
        </NavLink>
        <NavLink href="/app/connections">
          <Icon d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
          Connections
        </NavLink>
      </nav>

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto px-3">
        {conversations.length === 0 ? (
          <p className="px-3 text-sm text-muted">Your chats will appear here.</p>
        ) : (
          group(conversations).map(([label, list]) => (
            <div key={label} className="mb-4">
              <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
              {list.map((c) => (
                <NavLink key={c.id} href={`/app/c/${c.id}`} exact className="truncate">
                  <span className="truncate">{c.title}</span>
                </NavLink>
              ))}
            </div>
          ))
        )}
      </div>

      <div className="space-y-3 border-t border-line p-4">
        {free && (
          <div className="rounded-2xl bg-sage-soft p-4 text-sm">
            <p className="font-medium text-sage-dark">
              {user.isAnonymous ? "Save your case" : "Upgrade to Plus"}
            </p>
            <p className="mt-1 text-muted">
              {Math.max(0, limit - used)} of {limit} free messages left this month.
            </p>
            {user.isAnonymous ? (
              <Link
                href="/sign-up"
                className="mt-3 block rounded-lg bg-sage px-3 py-2 text-center font-medium text-white hover:bg-sage-dark"
              >
                Create an account
              </Link>
            ) : (
              <UpgradeButton className="mt-3 w-full rounded-lg bg-sage px-3 py-2 font-medium text-white hover:bg-sage-dark">
                See plans
              </UpgradeButton>
            )}
          </div>
        )}
        <div className="flex items-center justify-between px-1 text-sm">
          <span className="truncate text-muted">{user.isAnonymous ? "Guest" : user.name}</span>
          {user.isAnonymous ? (
            <Link href="/sign-in" className="text-muted hover:text-ink">
              Sign in
            </Link>
          ) : (
            <SignOutButton />
          )}
        </div>
      </div>
    </aside>
  );
}

/** Compact nav for phones, where the sidebar is hidden. */
export function MobileNav({ guest }: { guest: boolean }) {
  return (
    <header className="flex items-center justify-between border-b border-line bg-card px-4 py-3 md:hidden">
      <Link href="/app" className="font-serif text-lg">
        Second Look
      </Link>
      <nav className="flex gap-3 text-sm text-muted">
        <Link href="/app">New</Link>
        <Link href="/app/records">Records</Link>
        <Link href="/app/connections">Connections</Link>
        {guest && <Link href="/sign-up" className="text-sage-dark">Save</Link>}
      </nav>
    </header>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
