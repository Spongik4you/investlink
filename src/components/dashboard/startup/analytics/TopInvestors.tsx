import type { TopInvestorItem } from "@/lib/dashboard/get-investment-analytics";

function formatUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}k`;
  return `$${n.toLocaleString("en-US")}`;
}

export function TopInvestors({ data }: { data: TopInvestorItem[] }) {
  const max = data.length > 0 ? data[0].totalUsd : 0;

  return (
    <div>
      <div className="mb-3">
        <div className="text-[15px] font-bold text-ink">Top investors</div>
        <div className="text-[12px] text-ink-4">Ranked by total invested.</div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-[200px] items-center justify-center rounded-[10px] border border-dashed border-line-strong bg-fill text-[12.5px] text-ink-4">
          No investments recorded yet.
        </div>
      ) : (
        <div className="space-y-[14px]">
          {data.map((inv, i) => (
            <div key={`${inv.name}-${i}`}>
              <div className="mb-[5px] flex items-center justify-between">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                  {inv.name}
                  {!inv.onPlatform && (
                    <span className="rounded-full bg-fill px-[6px] py-[1px] text-[10px] font-medium text-ink-3">
                      External
                    </span>
                  )}
                </div>
                <span className="text-[13px] font-semibold text-accent">
                  {formatUsd(inv.totalUsd)}
                </span>
              </div>
              <div className="h-[7px] w-full overflow-hidden rounded-full bg-fill">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${max > 0 ? (inv.totalUsd / max) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
