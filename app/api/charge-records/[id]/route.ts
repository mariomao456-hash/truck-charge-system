import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import {
  isPriceAlert,
  parseReceiptImages,
  startOfDay,
  stringifyReceiptImages,
  validateChargeRecordInput,
  type ChargeRecordInput,
} from "@/lib/charge-record-utils";
import {
  assertRecordInOrganization,
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function findDuplicateRecord(
  input: ChargeRecordInput,
  organizationId: string,
  excludeId: string,
) {
  const chargeDate = new Date(input.chargeDate);

  return prisma.chargeRecord.findFirst({
    where: {
      organizationId,
      id: { not: excludeId },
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

export async function GET(_request: Request, context: RouteContext) {
  const session = await getSessionUser();
  if (!session) {
    return jsonError("请先登录", 401);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const { id } = await context.params;
    const record = await prisma.chargeRecord.findUnique({
      where: { id },
      include: {
        vehicle: true,
        driver: true,
      },
    });

    const check = assertRecordInOrganization(record, organizationId, "充电记录");
    if (!check.ok) {
      return jsonError(check.error, check.status);
    }

    const safeRecord = record!;

    return jsonOk({
      ...safeRecord,
      receiptImages: parseReceiptImages(safeRecord.receiptImages),
    });
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}

export async function PUT(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const session = await getSessionUser();
  if (!session) {
    return jsonError("请先登录", 401);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const existing = await prisma.chargeRecord.findUnique({ where: { id } });

    const check = assertRecordInOrganization(
      existing,
      organizationId,
      "充电记录",
    );
    if (!check.ok) {
      return jsonError(check.error, check.status);
    }

    if (
      existing!.reviewStatus !== "PENDING" &&
      existing!.reviewStatus !== "REJECTED"
    ) {
      return jsonError("仅待审核或已驳回记录可以编辑", 409);
    }

    const isResubmit = existing!.reviewStatus === "REJECTED";

    const body = await parseJsonBody<ChargeRecordInput>(request);
    if (!body) {
      return jsonError("请求数据格式不正确");
    }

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

    const duplicate = await findDuplicateRecord(input, organizationId, id);
    const record = await prisma.chargeRecord.update({
      where: { id },
      data: {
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
        ...(isResubmit
          ? {
              reviewStatus: "PENDING",
              rejectReason: null,
              reviewedAt: null,
              reviewerId: null,
            }
          : {}),
      },
      include: {
        vehicle: true,
        driver: true,
      },
    });

    return jsonOk({
      ...record,
      receiptImages: parseReceiptImages(record.receiptImages),
    });
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getSessionUser();
  if (!session) {
    return jsonError("请先登录", 401);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const { id } = await context.params;
    const existing = await prisma.chargeRecord.findUnique({ where: { id } });

    const check = assertRecordInOrganization(
      existing,
      organizationId,
      "充电记录",
    );
    if (!check.ok) {
      return jsonError(check.error, check.status);
    }

    if (existing!.reviewStatus !== "PENDING") {
      return jsonError("仅待审核记录可以删除", 409);
    }

    await prisma.chargeRecord.delete({ where: { id } });
    return jsonOk({ id });
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}
