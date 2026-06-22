import type { ExportPeriod } from "@/lib/export-utils";
import { getExportDateRange } from "@/lib/export-utils";
import { prisma } from "@/lib/prisma";
import { WORKSTATION_REVIEW_STATUSES } from "@/lib/stats-config";

export type SummaryPeriod = ExportPeriod | "all";

const validPeriods: SummaryPeriod[] = ["day", "week", "month", "all"];

export function parseSummaryPeriod(value: string | undefined): SummaryPeriod {
  if (value && validPeriods.includes(value as SummaryPeriod)) {
    return value as SummaryPeriod;
  }
  return "day";
}

export function getSummaryPeriodLabel(period: SummaryPeriod) {
  if (period === "day") return "今日";
  if (period === "week") return "本周";
  if (period === "month") return "本月";
  return "历史累计";
}

export function getSummaryDateRange(period: SummaryPeriod, now = new Date()) {
  if (period === "all") {
    return null;
  }
  return getExportDateRange(period, now);
}

export async function fetchChargeSummary(options: {
  organizationId: string;
  period: SummaryPeriod;
  driverId?: string | null;
}) {
  const range = getSummaryDateRange(options.period);

  const records = await prisma.chargeRecord.findMany({
    where: {
      organizationId: options.organizationId,
      reviewStatus: { in: WORKSTATION_REVIEW_STATUSES },
      ...(options.driverId ? { driverId: options.driverId } : {}),
      ...(range
        ? {
            chargeDate: {
              gte: range.start,
              lte: range.end,
            },
          }
        : {}),
    },
    select: {
      kwh: true,
      amount: true,
    },
  });

  const count = records.length;
  const kwh = records.reduce((sum, item) => sum + item.kwh, 0);
  const amount = records.reduce((sum, item) => sum + item.amount, 0);

  return { count, kwh, amount };
}
