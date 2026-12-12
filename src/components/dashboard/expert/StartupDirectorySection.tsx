"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  DirectoryResults,
  LayoutToggle,
  useDirectoryLayout,
} from "@/components/dashboard/shared/directory";
import type { StartupDirectoryCard } from "@/lib/dashboard/get-startup-directory";
import { StartupDirectoryCardItem } from "./StartupDirectoryCardItem";

export function StartupDirectorySection({
  startups,
  fundingStages,
}: {
  startups: StartupDirectoryCard[];
  fundingStages: string[];
}) {
  const [search, setSearch] = useState("");
  const [layout, setLayout] = useDirectoryLayout(
    "investlink:layout:expert-startups",
  );
  const [stage, setStage] = useState("");

  const filtered = useMemo(() => {
    return startups.filter((s) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = [
          s.companyName,
          s.oneLiner ?? "",
          ...s.industries,
          ...s.expertNeeds,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (stage && s.fundingStage !== stage) return false;
      return true;
    });
  }, [startups, search, stage]);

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
          {fundingStages.map((fs) => (
            <option key={fs} value={fs}>
              {fs}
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
          No startups match your filters. Try widening the search.
        </div>
      ) : (
        <DirectoryResults layout={layout}>
          {filtered.map((startup) => (
            <StartupDirectoryCardItem
              layout={layout}
              key={startup.startupProfileId}
              startup={startup}
            />
          ))}
        </DirectoryResults>
      )}
    </section>
  );
}
