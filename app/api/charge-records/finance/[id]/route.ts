import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import { parseReceiptImages } from "@/lib/charge-record-utils";
import type { PaymentMethod } from "@/generated/prisma/client";
import {
  financeAmendChargeRecord,
  formatFinanceRecordResponse,
  type FinanceAmendAction,
} from "@/lib/finance-amend-utils";
import {
  assertRecordInOrganization,
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";

export const runtime = "nodejs";

type FinanceAmendBody = {
  chargeDate?: string;
  vehicleId?: string;
  driverId?: string;
  stationName?: string;
  kwh?: number;
  amount?: number;
  paymentMethod?: PaymentMethod;
  receiptImages?: string[];
  note?: string;
  action?: FinanceAmendAction;
  correctionNote?: string;
};

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSessionUser();
  if (!session || !["FINANCE", "ADMIN"].includes(session.role)) {
    return jsonError("无权进行财务更正", 403);
  }

  const { id } = await context.params;
  const body = await parseJsonBody<FinanceAmendBody>(request);
  if (!body?.action) {
    return jsonError("请指定操作类型");
  }

  const validActions: FinanceAmendAction[] = [
    "save",
    "save_and_approve",
    "revoke_approval",
  ];
  if (!validActions.includes(body.action)) {
    return jsonError("无效的操作类型");
  }

  try {
    const organizationId = requireOrganizationId(session);

    if (body.action === "revoke_approval") {
      const existing = await prisma.chargeRecord.findUnique({ where: { id } });
      const check = assertRecordInOrganization(
        existing,
        organizationId,
        "充电记录",
      );
      if (!check.ok) {
        return jsonError(check.error, check.status);
      }

      const result = await financeAmendChargeRecord(
        id,
        {
          chargeDate: existing!.chargeDate.toISOString().slice(0, 10),
          vehicleId: existing!.vehicleId,
          driverId: existing!.driverId,
          stationName: existing!.stationName,
          kwh: existing!.kwh,
          amount: existing!.amount,
          paymentMethod: existing!.paymentMethod,
          receiptImages: parseReceiptImages(existing!.receiptImages),
          note: existing!.note ?? undefined,
        },
        "revoke_approval",
        { operatorId: session.id, organizationId },
      );

      if (!result.ok) {
        return jsonError(result.error, 409);
      }

      const updated = await prisma.chargeRecord.findUniqueOrThrow({
        where: { id },
        include: { vehicle: true, driver: true },
      });
      return jsonOk(formatFinanceRecordResponse(updated));
    }

    if (!body.driverId || !body.vehicleId || !body.chargeDate) {
      return jsonError("请填写完整的充电记录信息");
    }

    const result = await financeAmendChargeRecord(
      id,
      {
        chargeDate: body.chargeDate,
        vehicleId: body.vehicleId,
        driverId: body.driverId,
        stationName: body.stationName?.trim() ?? "",
        kwh: Number(body.kwh),
        amount: Number(body.amount),
        paymentMethod: body.paymentMethod!,
        receiptImages: body.receiptImages ?? [],
        note: body.note?.trim(),
      },
      body.action,
      {
        operatorId: session.id,
        organizationId,
        correctionNote: body.correctionNote,
      },
    );

    if (!result.ok) {
      const status = result.error.includes("不存在") ? 404 : 409;
      return jsonError(result.error, status);
    }

    const updated = await prisma.chargeRecord.findUniqueOrThrow({
      where: { id },
      include: { vehicle: true, driver: true },
    });

    return jsonOk(formatFinanceRecordResponse(updated));
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}
