"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const CLIENT_NAV = [
  { href: "/", label: "Home" },
  { href: "/bracket", label: "Bracket" },
  { href: "/matches", label: "Schedule" },
  { href: "/teams", label: "Teams" },
];

const ADMIN_NAV = [
  { href: "/admin/matches/live", label: "Live Control" },
  { href: "/admin/matches", label: "Matches" },
  { href: "/admin/teams", label: "Teams" },
  { href: "/admin/players", label: "Players" },
];

export default function Header() {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  const nav = isAdmin ? ADMIN_NAV : CLIENT_NAV;

  const isActive = (href: string) => {
    // "/admin/matches" must not light up while on "/admin/matches/live".
    const exact = href === "/" || href === "/admin/matches";
    return exact ? pathname === href : pathname.startsWith(href);
  };

  return (
    <header className="mb-[30px] flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
      <Link href={isAdmin ? "/admin/matches/live" : "/"} className="block">
        <div
          className={`font-mono text-[11px] font-semibold tracking-[3px] ${
            isAdmin ? "text-gold" : "text-accent"
          }`}
        >
          {isAdmin ? "ADMIN · WORLD CUP ’26" : "WORLD CUP ’26 · KNOCKOUTS"}
        </div>
        <div className="text-[26px] font-extrabold tracking-[-0.5px]">
          {isAdmin ? "SCOREBOARD CONTROL" : "SCOREBOARD"}
        </div>
      </Link>

      <nav className="flex w-full flex-wrap justify-center sm:w-auto sm:justify-end">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`px-4 py-[10px] text-sm font-semibold transition-colors hover:text-accent ${
              isActive(item.href)
                ? "border-b-2 border-accent text-accent"
                : "text-ink-secondary"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
