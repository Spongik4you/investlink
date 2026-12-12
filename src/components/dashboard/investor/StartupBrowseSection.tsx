"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  DirectoryResults,
  LayoutToggle,
  useDirectoryLayout,
} from "@/components/dashboard/shared/directory";
import { SECTORS } from "@/lib/taxonomy";
import type { StartupForInvestorCard } from "@/lib/dashboard/get-startups-for-investor";
import { StartupCardItem } from "./StartupCardItem";

export function StartupBrowseSection({
  startups,
  fundingStages,
}: {
  startups: StartupForInvestorCard[];
  fundingStages: string[];
}) {
  const [search, setSearch] = useState("");
  const [layout, setLayout] = useDirectoryLayout(
    "investlink:layout:investor-startups",
  );
  const [stage, setStage] = useState("");

  const industries = useMemo(() => {
    const set = new Set<string>();
    for (const s of startups) for (const i of s.industries) set.add(i);
    return SECTORS.sortedLabels(Array.from(set));
  }, [startups]);

  const [industry, setIndustry] = useState("");

  const filtered = useMemo(() => {
    return startups.filter((s) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = [s.companyName, s.oneLiner ?? "", ...s.industries]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (stage && s.fundingStage !== stage) return false;
      if (industry && !s.industries.includes(industry)) return false;
      return true;
    });
  }, [startups, search, stage, industry]);

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-auto">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-[14px] w-[14px] -translate-y-1/2 text-ink-4" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search startups…"
            className="w-full rounded-full border border-transparent bg-surface/80 shadow-[0_0_0_0.5px_rgb(20_24_34/0.14)] py-[8px] pl-9 pr-3 text-[13px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface sm:w-[240px]"
          />
        </div>

        <select
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          className="min-w-0 flex-1 basis-[calc(50%-4px)] rounded-full border border-transparent bg-surface/80 shadow-[0_0_0_0.5px_rgb(20_24_34/0.14)] px-4 py-[8px] text-[13px] text-ink-2 outline-none focus:border-accent/40 focus:bg-surface sm:flex-none sm:basis-auto"
        >
          <option value="">Funding stage</option>
          {fundingStages.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          className="min-w-0 flex-1 basis-[calc(50%-4px)] rounded-full border border-transparent bg-surface/80 shadow-[0_0_0_0.5px_rgb(20_24_34/0.14)] px-4 py-[8px] text-[13px] text-ink-2 outline-none focus:border-accent/40 focus:bg-surface sm:flex-none sm:basis-auto"
        >
          <option value="">Industry</option>
          {industries.map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </select>

        <div className="flex w-full items-center justify-between gap-3 sm:ml-auto sm:w-auto">
          <span className="text-[12.5px] text-ink-4">
            {filtered.length} {filtered.length === 1 ? "startup" : "startups"}
          </span>
          <LayoutToggle value={layout} onChange={setLayout} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-card border border-dashed border-line-strong bg-fill px-5 py-10 text-center text-[13px] text-ink-4">
          No startups match your filters.
        </div>
      ) : (
        <DirectoryResults layout={layout}>
          {filtered.map((s) => (
            <StartupCardItem
              layout={layout}
              key={s.startupProfileId}
              startup={s}
            />
          ))}
        </DirectoryResults>
      )}
    </section>
  );
}
