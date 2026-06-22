import Link from "next/link";
import { StatCard } from "@/components/stat-card";
import { StatsRulesBanner } from "@/components/stats-rules-banner";
import {
  getSummaryPeriodLabel,
  type SummaryPeriod,
} from "@/lib/summary-utils";
import { statsRuleCopy } from "@/lib/stats-config";

const periods: SummaryPeriod[] = ["day", "week", "month", "all"];

type WorkstationSummaryProps = {
  period: SummaryPeriod;
  scopeLabel: "my" | "all";
  showReportLink?: boolean;
  summary: {
    count: number;
    kwh: number;
    amount: number;
  };
};

function getCardTitle(base: string, period: SummaryPeriod, scopeLabel: "my" | "all") {
  const prefix = scopeLabel === "my" ? "我的" : "";
  const periodLabel = getSummaryPeriodLabel(period);
  return `${prefix}${periodLabel}${base}`;
}

export function WorkstationSummary({
  period,
  scopeLabel,
  showReportLink = false,
  summary,
}: WorkstationSummaryProps) {
  const scopeText = scopeLabel === "my" ? "仅本人" : "全公司";
  const hint = `${scopeText} · ${statsRuleCopy.workstation.body}`;

  return (
    <section className="mb-10 space-y-4">
      <StatsRulesBanner
        variant="workstation"
        showReportLink={showReportLink}
      />
      <div className="segment-tabs flex w-full flex-wrap">
        {periods.map((item) => {
          const active = period === item;
          return (
            <Link
              key={item}
              href={`/?period=${item}`}
              className={`segment-tab ${
                active ? "segment-tab-active" : "segment-tab-inactive"
              }`}
            >
              {getSummaryPeriodLabel(item)}
            </Link>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title={getCardTitle("充电次数", period, scopeLabel)}
          value={`${summary.count} 次`}
          hint={hint}
          accent="emerald"
        />
        <StatCard
          title={getCardTitle("充电电量", period, scopeLabel)}
          value={`${summary.kwh.toFixed(2)} kWh`}
          hint={hint}
          accent="blue"
        />
        <StatCard
          title={getCardTitle("充电费用", period, scopeLabel)}
          value={`¥${summary.amount.toFixed(2)}`}
          hint={hint}
          accent="amber"
        />
      </div>
    </section>
  );
}
