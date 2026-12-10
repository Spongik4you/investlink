import { DollarSign, FileText, Users, TrendingUp } from "lucide-react";
import type { SummaryMetrics as SummaryMetricsType } from "@/lib/dashboard/get-investment-analytics";

function formatUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}k`;
  return `$${n.toLocaleString("en-US")}`;
}

function Card({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-[8px] bg-accent-soft">
        {icon}
      </div>
      <div className="text-[24px] font-bold leading-tight text-ink">
        {value}
      </div>
      <div className="text-[12.5px] text-ink-4">{label}</div>
    </div>
  );
}

export function SummaryMetrics({ data }: { data: SummaryMetricsType }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Card
        icon={<DollarSign className="h-[18px] w-[18px] text-accent" />}
        value={formatUsd(data.totalRaisedUsd)}
        label="Total raised"
      />
      <Card
        icon={<FileText className="h-[18px] w-[18px] text-accent" />}
        value={String(data.investmentCount)}
        label="Investments"
      />
      <Card
        icon={<Users className="h-[18px] w-[18px] text-accent" />}
        value={String(data.distinctInvestorCount)}
        label="Investors"
      />
      <Card
        icon={<TrendingUp className="h-[18px] w-[18px] text-accent" />}
        value={formatUsd(data.averageInvestmentUsd)}
        label="Avg investment"
      />
    </div>
  );
}
