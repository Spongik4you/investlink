"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { MoreHorizontal, TrendingUp, X, type LucideIcon } from "lucide-react";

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
  /** main = paginile de lucru; account = Notifications și Settings, jos. */
  section: "main" | "account";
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

/** Pe telefon, bara de jos are cel mult 5 butoane (ca în iOS). */
const MAX_TABS = 5;

export function DashboardLayoutClient<TPageKey extends string>({
  navData,
  navItems,
  pageMeta,
  getPageFromPathname,
  dashboardDateLabel,
  children,
}: Props<TPageKey>) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPage = getPageFromPathname(pathname);
  // Pe telefon, meniul complet e un sertar (deschis din „More”); pe ecrane ≥ md e fix.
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
  const mainItems = navItems.filter((item) => item.section === "main");
  const accountItems = navItems.filter((item) => item.section === "account");
  const subtitle = currentPage === "dashboard" ? dashboardDateLabel : meta.subtitle;

  // Bara de jos (telefon): paginile principale + Settings. Notificările sunt la clopoțel.
  // Dacă nu încap toate, primele 4 + „More”, care deschide meniul complet.
  const settingsItem = accountItems.find((i) => i.key === "settings");
  const tabCandidates = settingsItem ? [...mainItems, settingsItem] : mainItems;
  const needsMore = tabCandidates.length > MAX_TABS;
  const tabItems = needsMore ? mainItems.slice(0, MAX_TABS - 1) : tabCandidates;
  const moreActive = needsMore && !tabItems.some((i) => i.key === currentPage);
  // Într-o conversație deschisă, bara de jos se ascunde (ca în Messages pe iPhone).
  const hideTabBar = currentPage === "messages" && searchParams.has("c");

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
            "flex items-center gap-[10px] rounded-[8px] px-[10px] py-[8px] text-[14px] font-medium transition-colors md:py-[7px] md:text-[13.5px]",
            isActive ? "bg-accent/10 font-semibold text-accent" : "text-ink-2 hover:bg-ink/5",
          )}
        >
          <Icon className="h-[17px] w-[17px]" strokeWidth={isActive ? 2.2 : 1.9} />
          <span className="flex-1">{item.label}</span>
          {item.key === "messages" && <UnreadMessagesBadge />}
        </Link>
      );
    });

  return (
    <div
      className="flex h-dvh bg-canvas text-ink [--header-h:56px] md:[--header-h:64px]"
      style={{ ["--tabbar-h" as string]: hideTabBar ? "0px" : "calc(56px + env(safe-area-inset-bottom))" }}
    >
      {/* Fundalul din spatele sertarului (doar pe telefon). */}
      <div
        aria-hidden
        onClick={closeMenu}
        className={cn(
          "fixed inset-0 z-40 bg-black/30 transition-opacity duration-200 md:hidden",
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        id="dashboard-nav"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-dvh w-[272px] max-w-[85vw] shrink-0 flex-col overflow-y-auto bg-surface shadow-float transition-transform duration-200 ease-out",
          "md:static md:z-auto md:w-[232px] md:translate-x-0 md:border-r md:border-line md:bg-surface/70 md:shadow-none md:backdrop-blur-xl",
          menuOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Logo -> site public. Sesiunea rămâne; e doar navigare. */}
        <div className="flex items-center px-3 pb-2 pt-4">
          <Link
            href="/"
            onClick={closeMenu}
            className="group flex flex-1 items-center gap-[10px] rounded-[10px] px-2 py-2 transition hover:bg-ink/5"
            title="Go to InvestLink home"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-accent shadow-sm">
              <TrendingUp className="h-4 w-4 text-white" />
            </div>
            <span className="text-[16px] font-semibold tracking-tight text-ink">InvestLink</span>
          </Link>
          <button
            type="button"
            onClick={closeMenu}
            aria-label="Close menu"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink-3 hover:bg-fill md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Main" className="space-y-[2px] px-3 pt-2">
          {renderItems(mainItems)}
        </nav>

        <div className="px-5 pb-[6px] pt-6 text-[11px] font-semibold text-ink-4">Account</div>
        <nav aria-label="Account" className="space-y-[2px] px-3">
          {renderItems(accountItems)}
        </nav>

        <div className="mt-auto px-3 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
          <AccountMenu fullName={navData.fullName} roleLabel={navData.roleLabel}>
            <Avatar initials={navData.initials} avatarUrl={navData.avatarUrl} />
          </AccountMenu>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[var(--header-h)] shrink-0 items-center gap-3 border-b border-line/70 bg-canvas/80 px-4 backdrop-blur-xl md:px-8">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[20px] font-bold tracking-tight text-ink md:text-[22px]">
              {meta.title}
            </h1>
            <div className="hidden truncate text-[12.5px] text-ink-3 md:block">{subtitle}</div>
          </div>
          <NotificationBell />
        </header>

        <main className="flex-1 overflow-y-auto px-4 pb-[calc(var(--tabbar-h)+16px)] pt-4 md:px-8 md:pb-8 md:pt-6">
          <div className="mx-auto w-full max-w-[1200px]">{children}</div>
        </main>
      </div>

      {/* Bara de taburi de jos, ca în iOS (doar pe telefon). */}
      {!hideTabBar && (
        <nav
          aria-label="Tabs"
          className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line/80 bg-surface/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
        >
          {tabItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex h-14 flex-1 flex-col items-center justify-center gap-[3px] text-[10.5px] font-medium",
                  isActive ? "text-accent" : "text-ink-4",
                )}
              >
                <Icon className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.2 : 1.8} />
                <span className="max-w-full truncate px-1">{item.label}</span>
                {item.key === "messages" && (
                  <span className="absolute left-1/2 top-[5px] ml-[6px]">
                    <UnreadMessagesBadge />
                  </span>
                )}
              </Link>
            );
          })}
          {needsMore && (
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="dashboard-nav"
              className={cn(
                "flex h-14 flex-1 flex-col items-center justify-center gap-[3px] text-[10.5px] font-medium",
                moreActive ? "text-accent" : "text-ink-4",
              )}
            >
              <MoreHorizontal className="h-[22px] w-[22px]" strokeWidth={moreActive ? 2.2 : 1.8} />
              <span>More</span>
            </button>
          )}
        </nav>
      )}
    </div>
  );
}
