import Link from "next/link";

function cn(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(" ");
}

export type PageTab<K extends string> = {
  key: K;
  label: string;
  /** Număr afișat ca insignă (ex. cereri în așteptare). 0/undefined = ascuns. */
  count?: number;
};

/**
 * Taburile unei pagini (ex. Investors: Requests · Discover). Starea e în URL
 * (?tab=…), deci tab-ul se poate partaja, merge cu Back și e randat pe server.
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
  return (
    // Control segmentat, ca în iOS: pe telefon ocupă toată lățimea, pe desktop doar cât îi trebuie.
    <nav aria-label="Sections" className="mb-6">
      <div className="flex w-full gap-[2px] rounded-[10px] bg-ink/[0.06] p-[3px] sm:inline-flex sm:w-auto">
        {tabs.map((t, i) => {
          const isActive = t.key === active;
          // Primul tab e implicit: URL curat, fără ?tab=.
          const href = i === 0 ? basePath : `${basePath}?tab=${t.key}`;
          return (
            <Link
              key={t.key}
              href={href}
              scroll={false}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-1 items-center justify-center gap-[6px] whitespace-nowrap rounded-[8px] px-4 py-[7px] text-[13px] font-semibold transition sm:flex-none",
                isActive ? "bg-surface text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)]" : "text-ink-3 hover:text-ink",
              )}
            >
              <span className="truncate">{t.label}</span>
              {!!t.count && (
                <span
                  className={cn(
                    "rounded-full px-[6px] text-[11px] font-bold leading-[17px]",
                    isActive ? "bg-accent text-white" : "bg-ink/10 text-ink-2",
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

/** Tab-ul activ din ?tab=, validat; necunoscut sau lipsă → primul tab. */
export function resolveTab<K extends string>(
  value: string | string[] | undefined,
  keys: readonly K[],
): K {
  const v = Array.isArray(value) ? value[0] : value;
  return (keys as readonly string[]).includes(v ?? "") ? (v as K) : keys[0];
}
