"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Sidebar link that highlights itself on its own page. */
export function NavLink({
  href,
  children,
  exact = false,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  exact?: boolean;
  className?: string;
}) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-sage-soft font-medium text-sage-dark" : "text-ink hover:bg-paper"} ${className}`}
    >
      {children}
    </Link>
  );
}
