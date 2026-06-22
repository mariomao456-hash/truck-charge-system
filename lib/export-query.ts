import type { Prisma } from "@/generated/prisma/client";
import type { ReviewStatus } from "@/generated/prisma/client";
import { endOfDay, startOfDay } from "@/lib/charge-record-utils";
import { paymentMethodLabels, reviewStatusLabels } from "@/lib/labels";
import { REPORT_REVIEW_STATUSES } from "@/lib/stats-config";

export const MAX_EXPORT_DAYS = 366;

export type ExportFilters = {
  organizationId?: string;
  startDate?: string;
  endDate?: string;
  driverIds?: string[];
  vehicleIds?: string[];
  plateNumber?: string;
  /** 空字符串表示全部状态；未传则默认仅已通过 */
  reviewStatus?: ReviewStatus | "" | null;
};

export function parseIdList(value: string | string[] | undefined | null) {
  if (!value) {
    return [];
  }
  const items = Array.isArray(value) ? value : value.split(",");
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

export function validateExportFilters(filters: ExportFilters) {
  if (!filters.startDate || !filters.endDate) {
    return "请选择开始日期和结束日期";
  }

  const start = new Date(filters.startDate);
  const end = new Date(filters.endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "日期格式不正确";
  }
  if (end < start) {
    return "结束日期不能早于开始日期";
  }

  const spanDays =
    (endOfDay(end).getTime() - startOfDay(start).getTime()) /
      (1000 * 60 * 60 * 24) +
    1;
  if (spanDays > MAX_EXPORT_DAYS) {
    return `导出时间跨度不能超过 ${MAX_EXPORT_DAYS} 天`;
  }

  return null;
}

export function buildExportWhere(
  filters: ExportFilters,
): Prisma.ChargeRecordWhereInput {
  const where: Prisma.ChargeRecordWhereInput = {};

  if (filters.organizationId) {
    where.organizationId = filters.organizationId;
  }

  if (filters.reviewStatus === "") {
    // 全部状态，不加审核条件
  } else if (filters.reviewStatus) {
    where.reviewStatus = filters.reviewStatus;
  } else {
    where.reviewStatus = { in: REPORT_REVIEW_STATUSES };
  }

  applyCommonExportFilters(where, filters);
  return where;
}

function applyCommonExportFilters(
  where: Prisma.ChargeRecordWhereInput,
  filters: ExportFilters,
) {
  const driverIds = filters.driverIds ?? [];
  if (driverIds.length > 0) {
    where.driverId = { in: driverIds };
  }

  const vehicleIds = filters.vehicleIds ?? [];
  if (vehicleIds.length > 0) {
    where.vehicleId = { in: vehicleIds };
  }

  const plateNumber = filters.plateNumber?.trim();
  if (plateNumber) {
    where.vehicle = {
      plateNumber: {
        contains: plateNumber,
      },
    };
  }

  if (filters.startDate || filters.endDate) {
    where.chargeDate = {
      ...(filters.startDate
        ? { gte: startOfDay(new Date(filters.startDate)) }
        : {}),
      ...(filters.endDate ? { lte: endOfDay(new Date(filters.endDate)) } : {}),
    };
  }
}

export function buildFinanceListWhere(options: {
  organizationId: string;
  reviewStatus?: ReviewStatus | null;
  driverId?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  plateNumber?: string | null;
}): Prisma.ChargeRecordWhereInput {
  const where: Prisma.ChargeRecordWhereInput = {
    organizationId: options.organizationId,
  };

  if (options.reviewStatus) {
    where.reviewStatus = options.reviewStatus;
  }

  applyCommonExportFilters(where, {
    startDate: options.startDate ?? undefined,
    endDate: options.endDate ?? undefined,
    driverIds: options.driverId ? [options.driverId] : [],
    plateNumber: options.plateNumber ?? undefined,
  });

  return where;
}

function formatDateTime(value: Date | null) {
  if (!value) {
    return "";
  }
  return value.toLocaleString("zh-CN", { hour12: false });
}

export function mapRecordsToExportRows(
  records: Array<{
    chargeDate: Date;
    stationName: string;
    kwh: number;
    amount: number;
    paymentMethod: keyof typeof paymentMethodLabels;
    reviewStatus: ReviewStatus;
    reviewedAt: Date | null;
    note: string | null;
    vehicle: { plateNumber: string; fleet: string };
    driver: { name: string; fleet: string };
  }>,
) {
  return records.map((record) => ({
    日期: record.chargeDate.toLocaleDateString("zh-CN"),
    车队: record.vehicle.fleet || record.driver.fleet,
    车牌号: record.vehicle.plateNumber,
    司机: record.driver.name,
    充电站: record.stationName,
    充电度数: record.kwh,
    充电金额: record.amount,
    支付方式: paymentMethodLabels[record.paymentMethod],
    审核状态: reviewStatusLabels[record.reviewStatus],
    审核时间: formatDateTime(record.reviewedAt),
    备注: record.note ?? "",
  }));
}

export function getCustomExportFileName(filters: ExportFilters) {
  const start = filters.startDate?.replace(/-/g, "") ?? "all";
  const end = filters.endDate?.replace(/-/g, "") ?? "all";
  return `charge-records-${start}-${end}.xlsx`;
}
