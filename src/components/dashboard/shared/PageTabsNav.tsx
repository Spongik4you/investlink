"use client";

import { useState } from "react";
import Link from "next/link";

import { SlidingPill } from "./SlidingPill";

function cn(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(" ");
}

export type PageTab<K extends string> = { key: K; label: string; count?: number };

/**
 * Taburile unei pagini, ca linkuri (?tab=…): control segmentat, ca în iOS.
 * Pastila se mută la apăsare, fără să aștepte răspunsul serverului.
 */
export function PageTabs<K extends string>({
  basePath,
  tabs,
  active,
}: {
  basePath: string;
  tabs: PageTab<K>[];
  active: K;
}) {
  const [pressed, setPressed] = useState<K | null>(null);
  const [lastActive, setLastActive] = useState(active);
  if (lastActive !== active) {
    setLastActive(active);
    setPressed(null);
  }
  const shown = pressed ?? active;

  return (
    <nav aria-label="Sections" className="mb-6">
      <div className="group/seg relative flex w-full gap-[2px] rounded-full bg-ink/[0.07] p-[3px] sm:inline-flex sm:w-auto">
        <SlidingPill active={shown} className="bg-surface shadow-[0_1px_4px_rgba(0,0,0,0.14)]" />
        {tabs.map((t, i) => {
          const isShown = t.key === shown;
          // Primul tab e implicit: URL curat, fără ?tab=.
          const href = i === 0 ? basePath : `${basePath}?tab=${t.key}`;
          return (
            <Link
              key={t.key}
              href={href}
              scroll={false}
              data-on={isShown}
              aria-current={t.key === active ? "page" : undefined}
              onNavigate={() => setPressed(t.key)}
              className={cn(
                "relative flex min-w-0 flex-auto items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-[8px] text-[13px] font-semibold transition-colors sm:flex-none sm:gap-[6px] sm:px-4",
                isShown ? "bg-surface text-ink group-data-[pill=on]/seg:bg-transparent" : "text-ink-3 hover:text-ink",
              )}
            >
              <span className="truncate">{t.label}</span>
              {!!t.count && (
                <span
                  className={cn(
                    "rounded-full px-[6px] text-[11px] font-bold leading-[17px] transition-colors",
                    isShown ? "bg-accent text-white" : "bg-ink/10 text-ink-2",
                  )}
                >
                  {t.count}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
