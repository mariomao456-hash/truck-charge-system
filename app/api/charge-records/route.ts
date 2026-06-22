import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import {
  endOfDay,
  isPriceAlert,
  parseReceiptImages,
  startOfDay,
  stringifyReceiptImages,
  validateChargeRecordInput,
  type ChargeRecordInput,
} from "@/lib/charge-record-utils";
import { buildFinanceListWhere } from "@/lib/export-query";
import { getSessionUser } from "@/lib/auth";
import { getCurrentDriverId } from "@/lib/driver-session";
import {
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";
import type { ReviewStatus } from "@/generated/prisma/client";

async function findDuplicateRecord(
  input: ChargeRecordInput,
  organizationId: string,
  excludeId?: string,
) {
  const chargeDate = new Date(input.chargeDate);

  return prisma.chargeRecord.findFirst({
    where: {
      organizationId,
      id: excludeId ? { not: excludeId } : undefined,
      vehicleId: input.vehicleId,
      amount: input.amount,
      kwh: input.kwh,
      chargeDate: {
        gte: startOfDay(chargeDate),
        lte: new Date(
          chargeDate.getFullYear(),
          chargeDate.getMonth(),
          chargeDate.getDate(),
          23,
          59,
          59,
          999,
        ),
      },
    },
  });
}

function tenantErrorResponse(error: unknown) {
  if (error instanceof TenantAccessError) {
    return jsonError(error.message, 403);
  }
  throw error;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");
  const driverIdParam = searchParams.get("driverId");
  const reviewStatus = searchParams.get("reviewStatus") as ReviewStatus | null;
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const plateNumber = searchParams.get("plateNumber")?.trim();

  const session = await getSessionUser();

  if (scope === "finance") {
    if (!session || !["FINANCE", "ADMIN"].includes(session.role)) {
      return jsonError("无权访问财务记录", 403);
    }

    try {
      const organizationId = requireOrganizationId(session);
      const records = await prisma.chargeRecord.findMany({
        where: buildFinanceListWhere({
          organizationId,
          reviewStatus,
          driverId: driverIdParam,
          startDate,
          endDate,
          plateNumber,
        }),
        include: {
          vehicle: true,
          driver: true,
        },
        orderBy: [{ chargeDate: "desc" }, { createdAt: "desc" }],
      });

      return jsonOk(
        records.map((record) => ({
          ...record,
          receiptImages: parseReceiptImages(record.receiptImages),
        })),
      );
    } catch (error) {
      return tenantErrorResponse(error);
    }
  }

  try {
    if (!session) {
      return jsonError("请先登录", 401);
    }
    const organizationId = requireOrganizationId(session);

    const where: {
      organizationId: string;
      driverId?: string;
      reviewStatus?: ReviewStatus;
    } = {
      organizationId,
    };

    if (reviewStatus) {
      where.reviewStatus = reviewStatus;
    }

    if (scope === "all" || reviewStatus) {
      if (driverIdParam) {
        where.driverId = driverIdParam;
      }
    } else {
      const driverId =
        session?.role === "DRIVER" && session.driverId
          ? session.driverId
          : driverIdParam ?? (await getCurrentDriverId());
      if (!driverId) {
        return jsonOk([]);
      }
      where.driverId = driverId;
    }

    const records = await prisma.chargeRecord.findMany({
      where,
      include: {
        vehicle: true,
        driver: true,
      },
      orderBy: [{ chargeDate: "desc" }, { createdAt: "desc" }],
    });

    return jsonOk(
      records.map((record) => ({
        ...record,
        receiptImages: parseReceiptImages(record.receiptImages),
      })),
    );
  } catch (error) {
    return tenantErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const body = await parseJsonBody<ChargeRecordInput>(request);
  if (!body) {
    return jsonError("请求数据格式不正确");
  }

  const session = await getSessionUser();
  if (!session) {
    return jsonError("请先登录", 401);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const driverId =
      session.role === "DRIVER" && session.driverId
        ? session.driverId
        : body.driverId;

    if (!driverId) {
      return jsonError("无法识别当前司机，请重新登录");
    }

    const input: ChargeRecordInput = {
      chargeDate: body.chargeDate,
      vehicleId: body.vehicleId,
      driverId,
      stationName: body.stationName?.trim() ?? "",
      kwh: Number(body.kwh),
      amount: Number(body.amount),
      paymentMethod: body.paymentMethod,
      receiptImages: body.receiptImages ?? [],
      note: body.note?.trim(),
    };

    const validationError = validateChargeRecordInput(input);
    if (validationError) {
      return jsonError(validationError);
    }

    const vehicle = await prisma.vehicle.findFirst({
      where: { id: input.vehicleId, organizationId },
    });
    if (!vehicle || vehicle.status !== "ACTIVE") {
      return jsonError("所选车辆不存在或已停用");
    }

    const driverVehicle = await prisma.driverVehicle.findUnique({
      where: {
        driverId_vehicleId: {
          driverId: input.driverId,
          vehicleId: input.vehicleId,
        },
      },
    });
    if (!driverVehicle) {
      return jsonError("该车辆不在您的常用列表中，请先到「我的常用车辆」添加");
    }

    const driver = await prisma.driver.findFirst({
      where: { id: input.driverId, organizationId },
    });
    if (!driver || driver.status !== "ACTIVE") {
      return jsonError("当前司机不存在或已离职");
    }

    const duplicate = await findDuplicateRecord(input, organizationId);
    const record = await prisma.chargeRecord.create({
      data: {
        organizationId,
        chargeDate: new Date(input.chargeDate),
        vehicleId: input.vehicleId,
        driverId: input.driverId,
        stationName: input.stationName,
        kwh: input.kwh,
        amount: input.amount,
        paymentMethod: input.paymentMethod,
        receiptImages: stringifyReceiptImages(input.receiptImages),
        note: input.note || null,
        isPriceAlert: isPriceAlert(input.amount, input.kwh),
        isDuplicateAlert: Boolean(duplicate),
      },
      include: {
        vehicle: true,
        driver: true,
      },
    });

    return jsonOk(
      {
        ...record,
        receiptImages: parseReceiptImages(record.receiptImages),
        warnings: {
          priceAlert: record.isPriceAlert
            ? `平均电价 ${(input.amount / input.kwh).toFixed(2)} 元/度，高于 ${2.5} 元/度`
            : null,
          duplicateAlert: record.isDuplicateAlert
            ? "检测到疑似重复记录（同车牌、同日期、同金额、同度数）"
            : null,
        },
      },
      201,
    );
  } catch (error) {
    return tenantErrorResponse(error);
  }
}
