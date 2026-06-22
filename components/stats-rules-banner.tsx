import Link from "next/link";
import { statsRuleCopy } from "@/lib/stats-config";

type StatsRulesBannerProps = {
  variant: keyof typeof statsRuleCopy;
  showReportLink?: boolean;
};

export function StatsRulesBanner({
  variant,
  showReportLink = false,
}: StatsRulesBannerProps) {
  const copy = statsRuleCopy[variant];

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
      <p className="font-medium">{copy.title}</p>
      <p className="mt-1 leading-6">{copy.body}</p>
      <p className="mt-1 leading-6 text-blue-800/90">
        {copy.footnote}
        {showReportLink && variant === "workstation" ? (
          <>
            {" "}
            <Link href="/reports" className="font-medium underline">
              前往费用报表
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}
