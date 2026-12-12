"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Menu, X } from "lucide-react";

import { NavbarAccount } from "./NavbarAccount";

const links = [
  { href: "/", label: "Home" },
  { href: "/investors", label: "Investors" },
  { href: "/startups", label: "Startups" },
  { href: "/experts", label: "Experts" },
  { href: "/pricing", label: "Pricing" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export default function Navbar() {
  const pathname = usePathname();
  // Meniul de pe telefon (sub md linkurile din bară sunt ascunse).
  const [open, setOpen] = useState(false);
  // „Sign In” e ascuns în bară pe telefon; delogat, apare în meniu.
  const { status } = useSession();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-3 top-2 z-50 md:top-3">
      {/* Capsulă de sticlă metalică, ca topbarul din dashboard. */}
      <div className="glass-metal mx-auto flex h-[60px] max-w-6xl items-center justify-between rounded-full pl-3 pr-2">
        <Link href="/" className="group flex items-center gap-2 font-bold text-slate-900">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-accent bg-linear-to-b from-white/30 to-transparent text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.5)]
                        transition-transform duration-200 group-hover:scale-105" aria-hidden="true">
            <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.0"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* trending line */}
                <path d="M4 16l6-6 4 4 6-6" />
                {/* arrow corner */}
                <path d="M20 8v6" />
                <path d="M20 8h-6" />
              </svg>
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">InvestLink</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={
                  active
                    ? "rounded-full bg-ink/[0.08] px-4 py-2 text-sm font-semibold text-accent"
                    : "rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-ink/5 hover:text-slate-900"
                }
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          <NavbarAccount />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="public-mobile-nav"
            className="icon-btn h-11 w-11 md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="public-mobile-nav"
          className="glass pop-in mt-2 origin-top-right rounded-[28px] p-2 md:hidden"
        >
          {links.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "block rounded-[20px] bg-ink/[0.07] px-4 py-3 text-[15px] font-semibold text-accent"
                    : "block rounded-[20px] px-4 py-3 text-[15px] font-semibold text-slate-700 hover:bg-ink/5"
                }
              >
                {l.label}
              </Link>
            );
          })}
          {status === "unauthenticated" && (
            <Link
              href="/auth/signin"
              onClick={() => setOpen(false)}
              className="block rounded-[20px] px-4 py-3 text-[15px] font-semibold text-slate-700 hover:bg-ink/5"
            >
              Sign In
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
