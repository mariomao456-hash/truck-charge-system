import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/auth";
import { parseJsonBody } from "@/lib/api-utils";
import {
  getExportDateRange,
  getPeriodFileName,
  type ExportPeriod,
} from "@/lib/export-utils";
import {
  buildExportWhere,
  getCustomExportFileName,
  mapRecordsToExportRows,
  parseIdList,
  validateExportFilters,
  type ExportFilters,
} from "@/lib/export-query";
import {
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";
import type { ReviewStatus } from "@/generated/prisma/client";

async function fetchExportRecords(filters: ExportFilters) {
  return prisma.chargeRecord.findMany({
    where: buildExportWhere(filters),
    include: {
      vehicle: true,
      driver: true,
    },
    orderBy: [{ chargeDate: "desc" }, { createdAt: "desc" }],
  });
}

function buildExcelResponse(rows: Record<string, string | number>[], fileName: string) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "充电记录");

  const buffer = XLSX.write(workbook, {
    type: "buffer",
    bookType: "xlsx",
  }) as Buffer;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName)}"`,
      "X-Export-Count": String(rows.length),
    },
  });
}

export async function GET(request: Request) {
  const auth = await requireSessionUser(["FINANCE", "ADMIN"]);
  if (!auth.user) {
    return Response.json({ ok: false, error: auth.error }, { status: 401 });
  }

  try {
    const organizationId = requireOrganizationId(auth.user);
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") as ExportPeriod | null;

    if (!period || !["day", "week", "month"].includes(period)) {
      return Response.json(
        { ok: false, error: "请指定导出周期：day / week / month" },
        { status: 400 },
      );
    }

    const { start, end } = getExportDateRange(period);
    const records = await fetchExportRecords({
      organizationId,
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
    });

    return buildExcelResponse(
      mapRecordsToExportRows(records),
      getPeriodFileName(period),
    );
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return Response.json({ ok: false, error: error.message }, { status: 403 });
    }
    throw error;
  }
}

type CustomExportBody = {
  startDate?: string;
  endDate?: string;
  driverIds?: string[];
  vehicleIds?: string[];
  plateNumber?: string;
  reviewStatus?: ReviewStatus | "" | null;
};

export async function POST(request: Request) {
  const auth = await requireSessionUser(["FINANCE", "ADMIN"]);
  if (!auth.user) {
    return Response.json({ ok: false, error: auth.error }, { status: 401 });
  }

  try {
    const organizationId = requireOrganizationId(auth.user);
    const body = await parseJsonBody<CustomExportBody>(request);
    if (!body) {
      return Response.json({ ok: false, error: "请求数据格式不正确" }, { status: 400 });
    }

    const filters: ExportFilters = {
      organizationId,
      startDate: body.startDate,
      endDate: body.endDate,
      driverIds: parseIdList(body.driverIds),
      vehicleIds: parseIdList(body.vehicleIds),
      plateNumber: body.plateNumber?.trim(),
      reviewStatus:
        body.reviewStatus === undefined ? undefined : body.reviewStatus,
    };

    const validationError = validateExportFilters(filters);
    if (validationError) {
      return Response.json({ ok: false, error: validationError }, { status: 400 });
    }

    const records = await fetchExportRecords(filters);

    if (records.length === 0) {
      return Response.json(
        { ok: false, error: "当前筛选条件下没有可导出的记录" },
        { status: 404 },
      );
    }

    return buildExcelResponse(
      mapRecordsToExportRows(records),
      getCustomExportFileName(filters),
    );
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return Response.json({ ok: false, error: error.message }, { status: 403 });
    }
    throw error;
  }
}
