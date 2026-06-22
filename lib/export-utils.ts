export type ExportPeriod = "day" | "week" | "month";

export function getExportDateRange(period: ExportPeriod, now = new Date()) {
  if (period === "day") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { start, end, label: "日统计" };
  }

  if (period === "week") {
    const start = new Date(now);
    const day = start.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diff);
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return { start, end, label: "周统计" };
  }

  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
    23,
    59,
    59,
    999,
  );
  return { start, end, label: "月统计" };
}

export function getPeriodFileName(period: ExportPeriod, now = new Date()) {
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  return `charge-records-${period}-${date}.xlsx`;
}
