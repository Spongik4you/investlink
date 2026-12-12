"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LayoutGrid, List } from "lucide-react";

import { SlidingPill } from "./SlidingPill";

export type DirectoryLayout = "grid" | "list";

function cn(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(" ");
}

/**
 * Grilă sau listă, ținută minte per director în localStorage.
 * Pe server și la primul render e „grid” (fără nepotrivire de hidratare).
 */
export function useDirectoryLayout(storageKey: string) {
  const [layout, setLayout] = useState<DirectoryLayout>("grid");

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- citire unică din localStorage după hidratare
    if (saved === "list" || saved === "grid") setLayout(saved);
  }, [storageKey]);

  const change = (next: DirectoryLayout) => {
    setLayout(next);
    window.localStorage.setItem(storageKey, next);
  };

  return [layout, change] as const;
}

export function LayoutToggle({
  value,
  onChange,
}: {
  value: DirectoryLayout;
  onChange: (v: DirectoryLayout) => void;
}) {
  const btn = (v: DirectoryLayout, label: string, Icon: typeof List) => (
    <button
      type="button"
      onClick={() => onChange(v)}
      aria-label={label}
      aria-pressed={value === v}
      data-on={value === v}
      title={label}
      className={cn(
        "relative flex h-9 w-9 items-center justify-center rounded-full transition md:h-8 md:w-8",
        value === v ? "bg-surface text-accent group-data-[pill=on]/seg:bg-transparent" : "text-ink-4 hover:text-ink-2",
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );

  return (
    <div className="group/seg relative flex shrink-0 gap-[2px] rounded-full bg-ink/[0.07] p-[3px]">
      <SlidingPill active={value} className="bg-surface shadow-[0_1px_4px_rgba(0,0,0,0.14)]" />
      {btn("grid", "Grid view", LayoutGrid)}
      {btn("list", "List view", List)}
    </div>
  );
}

/** Containerul rezultatelor: grilă de carduri sau listă de rânduri. */
export function DirectoryResults({
  layout,
  children,
}: {
  layout: DirectoryLayout;
  children: ReactNode;
}) {
  return layout === "list" ? (
    <div className="stagger divide-y divide-line-soft overflow-hidden rounded-card border border-line bg-surface">
      {children}
    </div>
  ) : (
    <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {children}
    </div>
  );
}

/**
 * Un rând din vizualizarea listă: avatar · nume, subtitlu și etichete · detaliu · acțiune.
 * Pe telefon, etichetele se ascund (nu încap lizibil), iar detaliul trece sub nume.
 */
export function DirectoryRow({
  avatar,
  title,
  subtitle,
  tags = [],
  meta,
  action,
}: {
  avatar: ReactNode;
  title: string;
  subtitle?: string | null;
  tags?: string[];
  meta?: string | null;
  action: ReactNode;
}) {
  const shown = tags.slice(0, 3);
  const more = tags.length - shown.length;
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="shrink-0">{avatar}</div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] font-bold text-ink">{title}</div>
        {subtitle && <div className="truncate text-[12px] text-ink-4">{subtitle}</div>}
        {shown.length > 0 && (
          <div className="mt-[6px] hidden min-w-0 items-center gap-[5px] overflow-hidden sm:flex">
            {shown.map((t) => (
              <span
                key={t}
                className="min-w-0 truncate whitespace-nowrap rounded-full bg-accent-soft px-[8px] py-[2px] text-[10.5px] font-medium text-accent"
              >
                {t}
              </span>
            ))}
            {more > 0 && <span className="shrink-0 px-1 text-[10.5px] text-ink-4">+{more}</span>}
          </div>
        )}
        {meta && <div className="mt-1 text-[12px] font-semibold text-ink-2 sm:hidden">{meta}</div>}
      </div>
      {meta && (
        <div className="hidden w-[130px] shrink-0 text-right text-[12.5px] font-semibold text-ink-2 sm:block">
          {meta}
        </div>
      )}
      <div className="w-[104px] shrink-0 md:w-[132px]">{action}</div>
    </div>
  );
}
