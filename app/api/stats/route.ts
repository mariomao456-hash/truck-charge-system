import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import { getExportDateRange } from "@/lib/export-utils";
import {
  buildChargeSummary,
  filterRecordsByChargeDate,
  REPORT_REVIEW_STATUSES,
} from "@/lib/stats-config";
import {
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";

export async function GET() {
  const session = await getSessionUser();
  if (!session || !["FINANCE", "ADMIN"].includes(session.role)) {
    return jsonError("无权访问费用报表", 403);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const now = new Date();
    const todayRange = getExportDateRange("day", now);
    const weekRange = getExportDateRange("week", now);
    const monthRange = getExportDateRange("month", now);

    const approvedRecords = await prisma.chargeRecord.findMany({
      where: {
        organizationId,
        reviewStatus: { in: REPORT_REVIEW_STATUSES },
      },
      include: {
        vehicle: true,
        driver: true,
      },
      orderBy: [{ chargeDate: "desc" }, { createdAt: "desc" }],
    });

    const todayRecords = filterRecordsByChargeDate(
      approvedRecords,
      todayRange.start,
      todayRange.end,
    );
    const weekRecords = filterRecordsByChargeDate(
      approvedRecords,
      weekRange.start,
      weekRange.end,
    );
    const monthRecords = filterRecordsByChargeDate(
      approvedRecords,
      monthRange.start,
      monthRange.end,
    );

    const vehicleMap = new Map<
      string,
      {
        plateNumber: string;
        model: string;
        records: Array<{ kwh: number; amount: number }>;
      }
    >();

    for (const record of approvedRecords) {
      const existing = vehicleMap.get(record.vehicleId);
      if (existing) {
        existing.records.push(record);
      } else {
        vehicleMap.set(record.vehicleId, {
          plateNumber: record.vehicle.plateNumber,
          model: record.vehicle.model,
          records: [record],
        });
      }
    }

    const driverMap = new Map<
      string,
      {
        name: string;
        phone: string;
        records: Array<{ kwh: number; amount: number }>;
      }
    >();

    for (const record of approvedRecords) {
      const existing = driverMap.get(record.driverId);
      if (existing) {
        existing.records.push(record);
      } else {
        driverMap.set(record.driverId, {
          name: record.driver.name,
          phone: record.driver.phone,
          records: [record],
        });
      }
    }

    const [pendingCount, rejectedCount] = await Promise.all([
      prisma.chargeRecord.count({
        where: { organizationId, reviewStatus: "PENDING" },
      }),
      prisma.chargeRecord.count({
        where: { organizationId, reviewStatus: "REJECTED" },
      }),
    ]);

    return jsonOk({
      pendingCount,
      rejectedCount,
      today: buildChargeSummary(todayRecords),
      week: buildChargeSummary(weekRecords),
      month: buildChargeSummary(monthRecords),
      vehicles: Array.from(vehicleMap.values())
        .map((item) => ({
          plateNumber: item.plateNumber,
          model: item.model,
          ...buildChargeSummary(item.records),
        }))
        .sort((a, b) => b.amount - a.amount),
      drivers: Array.from(driverMap.values())
        .map((item) => ({
          name: item.name,
          phone: item.phone,
          ...buildChargeSummary(item.records),
        }))
        .sort((a, b) => b.count - a.count),
    });
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}
