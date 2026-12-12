"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  DirectoryResults,
  LayoutToggle,
  useDirectoryLayout,
} from "@/components/dashboard/shared/directory";
import { AVAILABILITY } from "@/lib/taxonomy";
import type { ExpertDirectoryCard } from "@/lib/dashboard/get-expert-directory";
import { ExpertDirectoryCardItem } from "./ExpertDirectoryCardItem";

type Props = {
  experts: ExpertDirectoryCard[];
  categories: string[];
};

const RATE_OPTIONS = [
  { label: "Hourly Rate", value: "" },
  { label: "< $100/h", value: "100" },
  { label: "< $200/h", value: "200" },
  { label: "< $300/h", value: "300" },
];

export function ExpertDirectorySection({ experts, categories }: Props) {
  const [search, setSearch] = useState("");
  const [layout, setLayout] = useDirectoryLayout(
    "investlink:layout:startup-experts",
  );
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState("");
  const [maxRate, setMaxRate] = useState("");

  // Filtrare pe client: setul e mic (≤60), deci nu justifică un round-trip
  // la server pentru fiecare tastă. Query-ul server-side rămâne sursa
  // inițială și suportă aceleași filtre dacă setul crește.
  const availabilities = useMemo(() => {
    const set = new Set<string>();
    for (const e of experts) if (e.availability) set.add(e.availability);
    return AVAILABILITY.sortedLabels(Array.from(set));
  }, [experts]);

  const filtered = useMemo(() => {
    return experts.filter((e) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = [e.fullName, e.title ?? "", ...e.skills]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category && e.primaryCategory !== category) return false;
      if (availability && e.availability !== availability) return false;
      if (maxRate) {
        const cap = Number(maxRate);
        if (e.hourlyRateUsd == null || e.hourlyRateUsd >= cap) return false;
      }
      return true;
    });
  }, [experts, search, category, availability, maxRate]);

  return (
    <section>
      {/* Filter bar */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-auto">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-[14px] w-[14px] -translate-y-1/2 text-ink-4" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search experts…"
            className="w-full rounded-full border border-transparent bg-surface/80 shadow-[0_0_0_0.5px_rgb(20_24_34/0.14)] py-[8px] pl-9 pr-3 text-[13px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface sm:w-[240px]"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="min-w-0 flex-1 basis-[calc(50%-4px)] rounded-full border border-transparent bg-surface/80 shadow-[0_0_0_0.5px_rgb(20_24_34/0.14)] px-4 py-[8px] text-[13px] text-ink-2 outline-none focus:border-accent/40 focus:bg-surface sm:flex-none sm:basis-auto"
        >
          <option value="">Category</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          className="min-w-0 flex-1 basis-[calc(50%-4px)] rounded-full border border-transparent bg-surface/80 shadow-[0_0_0_0.5px_rgb(20_24_34/0.14)] px-4 py-[8px] text-[13px] text-ink-2 outline-none focus:border-accent/40 focus:bg-surface sm:flex-none sm:basis-auto"
        >
          <option value="">Availability</option>
          {availabilities.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>

        <select
          value={maxRate}
          onChange={(e) => setMaxRate(e.target.value)}
          className="min-w-0 flex-1 basis-[calc(50%-4px)] rounded-full border border-transparent bg-surface/80 shadow-[0_0_0_0.5px_rgb(20_24_34/0.14)] px-4 py-[8px] text-[13px] text-ink-2 outline-none focus:border-accent/40 focus:bg-surface sm:flex-none sm:basis-auto"
        >
          {RATE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>

        <div className="flex w-full items-center justify-between gap-3 sm:ml-auto sm:w-auto">
          <span className="text-[12.5px] text-ink-4">
            {filtered.length} {filtered.length === 1 ? "expert" : "experts"}
          </span>
          <LayoutToggle value={layout} onChange={setLayout} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-card border border-dashed border-line-strong bg-fill px-5 py-10 text-center text-[13px] text-ink-4">
          No experts match your filters. Try widening the search.
        </div>
      ) : (
        <DirectoryResults layout={layout}>
          {filtered.map((expert) => (
            <ExpertDirectoryCardItem
              layout={layout}
              key={expert.expertProfileId}
              expert={expert}
            />
          ))}
        </DirectoryResults>
      )}
    </section>
  );
}
