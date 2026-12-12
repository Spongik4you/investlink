"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { MoreHorizontal, TrendingUp, X, type LucideIcon } from "lucide-react";

import { NotificationBell } from "./NotificationBell";
import { AccountMenu } from "./AccountMenu";
import { useDragToDismiss } from "./Sheet";
import { SlidingPill } from "./SlidingPill";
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
  // Pe telefon, meniul complet e un panou de sticlă care urcă de jos (din „More”); pe ecrane ≥ md e fix.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLElement>(null);
  const closeMenu = () => {
    // După o tragere cu degetul: panoul continuă din poziția în care a rămas.
    if (menuRef.current) {
      menuRef.current.style.transition = "";
      menuRef.current.style.translate = "";
    }
    setMenuOpen(false);
  };
  const menuDrag = useDragToDismiss(menuRef, closeMenu, menuOpen);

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
            "flex items-center gap-[12px] rounded-[16px] px-[14px] py-[12px] text-[15px] font-medium transition-colors md:gap-[10px] md:rounded-full md:px-3 md:py-[8px] md:text-[13.5px]",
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
      className="app-backdrop flex h-dvh text-ink [--header-h:76px] md:[--header-h:92px]"
      style={{ ["--tabbar-h" as string]: hideTabBar ? "0px" : "calc(76px + env(safe-area-inset-bottom))" }}
    >
      {/* Fundalul din spatele panoului „More” (doar pe telefon). */}
      <div
        aria-hidden
        onClick={closeMenu}
        className={cn(
          "fixed inset-0 z-40 bg-black/20 transition-opacity duration-200 md:hidden",
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        id="dashboard-nav"
        ref={menuRef}
        className={cn(
          "fixed inset-x-2 bottom-[calc(8px+env(safe-area-inset-bottom))] z-50 flex max-h-[86dvh] shrink-0 flex-col transition-[translate,visibility] duration-[420ms] ease-ios",
          "md:visible md:relative md:inset-auto md:z-40 md:my-3 md:ml-3 md:max-h-none md:w-[232px] md:translate-y-0",
          menuOpen ? "translate-y-0" : "invisible translate-y-[calc(100%+24px)]",
        )}
      >
        {/* Sticla e un strat separat, ca meniul de cont să-și poată face propriul blur. */}
        <div aria-hidden className="glass absolute inset-0 -z-10 rounded-[32px] md:rounded-[24px]" />
        {/* Logo -> site public. Sesiunea rămâne; e doar navigare. */}
        <div {...menuDrag} className="relative flex touch-none items-center px-3 pb-2 pt-5 md:touch-auto md:pt-4">
          <div aria-hidden className="absolute left-1/2 top-2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-ink/20 md:hidden" />
          <Link
            href="/"
            onClick={closeMenu}
            className="group flex flex-1 items-center gap-[10px] rounded-full px-2 py-2 transition hover:bg-ink/5"
            title="Go to InvestLink home"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent bg-linear-to-b from-white/30 to-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_2px_6px_rgba(10,102,232,0.35)]">
              <TrendingUp className="h-4 w-4 text-white" />
            </div>
            <span className="text-[16px] font-semibold tracking-tight text-ink">InvestLink</span>
          </Link>
          <button
            type="button"
            onClick={closeMenu}
            aria-label="Close menu"
            className="icon-btn h-10 w-10 md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pe telefon fiecare secțiune e un grup rotunjit, ca în meniurile iOS. */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3">
          <nav aria-label="Main" className="rounded-[22px] bg-ink/[0.05] p-1 md:mt-2 md:space-y-[2px] md:bg-transparent md:p-0">
            {renderItems(mainItems)}
          </nav>

          <div className="hidden px-3 pb-[6px] pt-6 text-[11px] font-semibold text-ink-3 md:block">Account</div>
          <nav aria-label="Account" className="mt-3 rounded-[22px] bg-ink/[0.05] p-1 md:mt-0 md:space-y-[2px] md:bg-transparent md:p-0">
            {renderItems(accountItems)}
          </nav>
        </div>

        <div className="shrink-0 p-3">
          <AccountMenu fullName={navData.fullName} roleLabel={navData.roleLabel}>
            <Avatar initials={navData.initials} avatarUrl={navData.avatarUrl} />
          </AccountMenu>
        </div>
      </aside>

      <div className="relative min-w-0 flex-1">
        {/* Topbarul plutește peste conținut: paginile se derulează pe sub sticlă. */}
        <header className="absolute inset-x-3 top-2 z-30 flex h-[56px] items-center gap-3 pl-5 pr-2 md:inset-x-7 md:top-3 md:h-[64px] md:pl-6 md:pr-3">
          <div aria-hidden className="glass-metal absolute inset-0 -z-10 rounded-full" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[19px] font-bold tracking-tight text-ink md:text-[20px]">
              {meta.title}
            </h1>
            <div className="hidden truncate text-[12px] text-ink-3 md:block">{subtitle}</div>
          </div>
          <NotificationBell />
        </header>

        <main className="h-full scroll-pt-[var(--header-h)] overflow-y-auto [scrollbar-width:thin] px-4 pb-[calc(var(--tabbar-h)+16px)] pt-[var(--header-h)] md:px-7 md:pb-8">
          <div className="page-stage mx-auto w-full max-w-[1200px]">{children}</div>
        </main>
      </div>

      {/* Bara de taburi: capsulă de sticlă plutitoare, ca în iOS (doar pe telefon). */}
      {!hideTabBar && (
        <nav
          aria-label="Tabs"
          className="glass-clear group/seg rise-in fixed inset-x-3 bottom-[calc(8px+env(safe-area-inset-bottom))] z-30 flex rounded-full p-1 md:hidden"
        >
          <SlidingPill active={moreActive ? "more" : currentPage} className="bg-ink/[0.08]" />
          {tabItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                data-on={isActive}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-[2px] rounded-full text-[10.5px] font-semibold transition-colors",
                  isActive ? "bg-ink/[0.08] text-accent group-data-[pill=on]/seg:bg-transparent" : "text-ink-2",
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
              data-on={moreActive}
              className={cn(
                "relative flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-[2px] rounded-full text-[10.5px] font-semibold transition-colors",
                moreActive ? "bg-ink/[0.08] text-accent group-data-[pill=on]/seg:bg-transparent" : "text-ink-2",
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
