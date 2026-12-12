"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  DirectoryResults,
  LayoutToggle,
  useDirectoryLayout,
} from "@/components/dashboard/shared/directory";
import { SECTORS } from "@/lib/taxonomy";
import type { InvestorForStartupCard } from "@/lib/dashboard/get-investors-for-startup";
import { InvestorCardItem } from "./InvestorCardItem";

export function InvestorBrowseSection({
  investors,
  investorTypes,
}: {
  investors: InvestorForStartupCard[];
  investorTypes: string[];
}) {
  const [search, setSearch] = useState("");
  const [layout, setLayout] = useDirectoryLayout(
    "investlink:layout:startup-investors",
  );
  const [type, setType] = useState("");
  const [sector, setSector] = useState("");

  const sectors = useMemo(() => {
    const set = new Set<string>();
    for (const inv of investors) for (const s of inv.sectors) set.add(s);
    return SECTORS.sortedLabels(Array.from(set));
  }, [investors]);

  const filtered = useMemo(() => {
    return investors.filter((inv) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = [inv.name, inv.title ?? "", ...inv.sectors]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (type && inv.investorType !== type) return false;
      if (sector && !inv.sectors.includes(sector)) return false;
      return true;
    });
  }, [investors, search, type, sector]);

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-auto">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-[14px] w-[14px] -translate-y-1/2 text-ink-4" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search investors…"
            className="w-full rounded-full border border-transparent bg-surface/80 shadow-[0_0_0_0.5px_rgb(20_24_34/0.14)] py-[8px] pl-9 pr-3 text-[13px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface sm:w-[240px]"
          />
        </div>

        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="min-w-0 flex-1 basis-[calc(50%-4px)] rounded-full border border-transparent bg-surface/80 shadow-[0_0_0_0.5px_rgb(20_24_34/0.14)] px-4 py-[8px] text-[13px] text-ink-2 outline-none focus:border-accent/40 focus:bg-surface sm:flex-none sm:basis-auto"
        >
          <option value="">Investor type</option>
          {investorTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          className="min-w-0 flex-1 basis-[calc(50%-4px)] rounded-full border border-transparent bg-surface/80 shadow-[0_0_0_0.5px_rgb(20_24_34/0.14)] px-4 py-[8px] text-[13px] text-ink-2 outline-none focus:border-accent/40 focus:bg-surface sm:flex-none sm:basis-auto"
        >
          <option value="">Sector</option>
          {sectors.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <div className="flex w-full items-center justify-between gap-3 sm:ml-auto sm:w-auto">
          <span className="text-[12.5px] text-ink-4">
            {filtered.length} {filtered.length === 1 ? "investor" : "investors"}
          </span>
          <LayoutToggle value={layout} onChange={setLayout} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-card border border-dashed border-line-strong bg-fill px-5 py-10 text-center text-[13px] text-ink-4">
          No investors match your filters.
        </div>
      ) : (
        <DirectoryResults layout={layout}>
          {filtered.map((inv) => (
            <InvestorCardItem
              layout={layout}
              key={inv.investorProfileId}
              investor={inv}
            />
          ))}
        </DirectoryResults>
      )}
    </section>
  );
}
