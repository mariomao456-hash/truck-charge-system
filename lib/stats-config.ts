import type { ReviewStatus } from "@/generated/prisma/client";

/** 工作台：司机上报后即计入，便于掌握进度 */
export const WORKSTATION_REVIEW_STATUSES: ReviewStatus[] = [
  "PENDING",
  "APPROVED",
];

/** 费用报表 / Excel 导出：仅计入财务已确认的数据 */
export const REPORT_REVIEW_STATUSES: ReviewStatus[] = ["APPROVED"];

export const statsRuleCopy = {
  workstation: {
    title: "工作台统计口径",
    body: "含「待审核 + 已通过」，不含「已驳回」。用于查看上报与审核进度，不等同于正式费用。",
    footnote: "正式费用以对账用的「费用报表」为准（仅已通过）。",
  },
  report: {
    title: "费用报表统计口径",
    body: "仅统计「审核通过」的记录，不含待审核与已驳回。与 Excel 导出规则一致。",
    footnote: "工作台数字可能更大，因为还包含尚未审核通过的记录。",
  },
  export: {
    title: "Excel 导出口径",
    body: "快捷导出默认仅含「审核通过」。自定义导出可选日期、司机、车辆与审核状态。",
    footnote: "自定义导出时间跨度最长 366 天；不选司机/车辆表示全部。",
  },
} as const;

export type ChargeSummaryRecord = {
  kwh: number;
  amount: number;
};

export type ChargeSummary = {
  count: number;
  kwh: number;
  amount: number;
  avgPrice: number;
};

export function buildChargeSummary(
  records: ChargeSummaryRecord[],
): ChargeSummary {
  const count = records.length;
  const kwh = records.reduce((sum, item) => sum + item.kwh, 0);
  const amount = records.reduce((sum, item) => sum + item.amount, 0);
  const avgPrice = kwh > 0 ? amount / kwh : 0;

  return {
    count,
    kwh: Number(kwh.toFixed(2)),
    amount: Number(amount.toFixed(2)),
    avgPrice: Number(avgPrice.toFixed(4)),
  };
}

export function filterRecordsByChargeDate<T extends { chargeDate: Date }>(
  records: T[],
  start: Date,
  end: Date,
) {
  return records.filter(
    (record) => record.chargeDate >= start && record.chargeDate <= end,
  );
}
