"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, TrendingUp, X, type LucideIcon } from "lucide-react";

import { NotificationBell } from "./NotificationBell";
import { AccountMenu } from "./AccountMenu";
import { UnreadMessagesBadge } from "./messages/UnreadMessagesBadge";
import type { ReactNode } from "react";

export type DashboardNavData = {
  fullName: string;
  firstName: string;
  email: string;
  avatarUrl: string | null;
  initials: string;
  roleLabel: string;
};

export type DashboardNavItem<TPageKey extends string> = {
  key: TPageKey;
  label: string;
  href: string;
  icon: LucideIcon;
  section: string;
};

export type DashboardPageMeta<TPageKey extends string> = Record<
  TPageKey,
  { title: string; subtitle: string }
>;

type Props<TPageKey extends string> = {
  navData: DashboardNavData;
  navItems: DashboardNavItem<TPageKey>[];
  pageMeta: DashboardPageMeta<TPageKey>;
  getPageFromPathname: (pathname: string) => TPageKey;
  dashboardDateLabel: string;
  children: ReactNode;
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function Avatar({
  initials,
  avatarUrl,
}: {
  initials: string;
  avatarUrl: string | null;
}) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={initials}
        className="h-[34px] w-[34px] rounded-full object-cover"
      />
    );
  }

  return (
    <div className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[linear-gradient(135deg,#60a5fa,#2563EB)] text-[13px] font-bold text-white">
      {initials}
    </div>
  );
}

export function DashboardLayoutClient<TPageKey extends string>({
  navData,
  navItems,
  pageMeta,
  getPageFromPathname,
  dashboardDateLabel,
  children,
}: Props<TPageKey>) {
  const pathname = usePathname();
  const currentPage = getPageFromPathname(pathname);
  // Pe telefon meniul lateral e un sertar; pe ecrane ≥ md rămâne fix.
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  const meta = pageMeta[currentPage];

  const coreItems = navItems.filter((item) => item.section === "core");
  const collaborationItems = navItems.filter(
    (item) => item.section === "collaboration",
  );
  const complianceItems = navItems.filter(
    (item) => item.section === "compliance",
  );

  const subtitle =
    currentPage === "dashboard" ? dashboardDateLabel : meta.subtitle;

  const renderItems = (items: DashboardNavItem<TPageKey>[]) =>
    items.map((item) => {
      const Icon = item.icon;
      const isActive = currentPage === item.key;

      return (
        <Link
          key={item.key}
          href={item.href}
          onClick={closeMenu}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "mx-1 my-[1px] flex items-center gap-[10px] rounded-[8px] px-3 py-[9px] text-[14px] font-medium transition-all",
            isActive
              ? "bg-[#EFF4FF] text-[#2563EB]"
              : "text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]",
          )}
        >
          <Icon className="h-4 w-4" />
          <span>{item.label}</span>
          {item.key === "messages" && <UnreadMessagesBadge />}
        </Link>
      );
    });

  return (
    <div className="flex h-dvh bg-[#F9FAFB] text-[#1F2937]">
      {/* Fundalul întunecat din spatele sertarului (doar pe telefon). */}
      <div
        aria-hidden
        onClick={closeMenu}
        className={cn(
          "fixed inset-0 z-40 bg-[#0F172A]/40 transition-opacity duration-200 md:hidden",
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        id="dashboard-nav"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-dvh w-[264px] max-w-[85vw] shrink-0 flex-col overflow-y-auto border-r border-[#E5E7EB] bg-white shadow-xl transition-transform duration-200 ease-out",
          "md:static md:z-auto md:w-[220px] md:translate-x-0 md:shadow-none",
          menuOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Logo -> site public. Sesiunea rămâne; e doar navigare. */}
        <div className="flex items-center border-b border-[#F3F4F6]">
          <Link
            href="/"
            onClick={closeMenu}
            className="group flex flex-1 items-center gap-[10px] px-5 py-[18px] transition hover:bg-[#F9FAFB]"
            title="Go to InvestLink home"
          >
            <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-[#2563EB] transition group-hover:bg-[#1d4ed8]">
              <TrendingUp className="h-[17px] w-[17px] text-white" />
            </div>
            <span className="text-[17px] font-bold text-[#111827] transition group-hover:text-[#2563EB]">
              InvestLink
            </span>
          </Link>
          <button
            type="button"
            onClick={closeMenu}
            aria-label="Close menu"
            className="mr-3 flex h-10 w-10 items-center justify-center rounded-[8px] text-[#6B7280] hover:bg-[#F3F4F6] md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-3 pt-[18px] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF]">
          Core Platform
        </div>
        <nav className="mt-[6px] px-1">{renderItems(coreItems)}</nav>

        {collaborationItems.length > 0 && (
          <>
            <div className="px-3 pt-[18px] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF]">
              Collaboration
            </div>
            <nav className="mt-[6px] px-1">
              {renderItems(collaborationItems)}
            </nav>
          </>
        )}

        {complianceItems.length > 0 && (
          <>
            <div className="px-3 pt-[18px] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF]">
              Compliance & Data
            </div>
            <nav className="mt-[6px] px-1">{renderItems(complianceItems)}</nav>
          </>
        )}

        <div className="mt-auto border-t border-[#F3F4F6] px-3 py-3">
          <AccountMenu
            fullName={navData.fullName}
            roleLabel={navData.roleLabel}
          >
            <Avatar initials={navData.initials} avatarUrl={navData.avatarUrl} />
          </AccountMenu>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[60px] shrink-0 items-center gap-2 border-b border-[#E5E7EB] bg-white px-3 sm:gap-4 md:px-7">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="dashboard-nav"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] text-[#374151] hover:bg-[#F3F4F6] md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-bold text-[#111827] md:text-[19px]">
              {meta.title}
            </div>
            <div className="hidden truncate text-[12px] text-[#9CA3AF] sm:block">
              {subtitle}
            </div>
          </div>

          <div className="relative hidden items-center lg:flex">
            <Search className="absolute left-[10px] h-[14px] w-[14px] text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search deals, experts, or docs…"
              className="h-9 w-[260px] rounded-[8px] border border-[#E5E7EB] bg-[#F9FAFB] pl-9 pr-3 text-[13px] text-[#374151] outline-none transition focus:border-[#2563EB] focus:bg-white"
            />
          </div>

          <NotificationBell />
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-7">{children}</main>
      </div>
    </div>
  );
}
