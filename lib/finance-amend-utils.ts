import { prisma } from "@/lib/prisma";
import {
  isPriceAlert,
  parseReceiptImages,
  startOfDay,
  stringifyReceiptImages,
  validateChargeRecordInput,
  type ChargeRecordInput,
} from "@/lib/charge-record-utils";
import type { ReviewStatus } from "@/generated/prisma/client";

export type FinanceAmendAction = "save" | "save_and_approve" | "revoke_approval";

export type FinanceAmendResult =
  | { ok: true; id: string; reviewStatus: ReviewStatus }
  | { ok: false; error: string };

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

export async function financeAmendChargeRecord(
  id: string,
  input: ChargeRecordInput,
  action: FinanceAmendAction,
  options: {
    operatorId: string;
    organizationId: string;
    correctionNote?: string;
  },
): Promise<FinanceAmendResult> {
  const record = await prisma.chargeRecord.findUnique({ where: { id } });
  if (!record) {
    return { ok: false, error: "充电记录不存在" };
  }
  if (record.organizationId !== options.organizationId) {
    return { ok: false, error: "充电记录不存在" };
  }
  if (record.reviewStatus === "REJECTED") {
    return { ok: false, error: "已驳回记录请由司机重新提交" };
  }

  const validationError = validateChargeRecordInput(input);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const vehicle = await prisma.vehicle.findFirst({
    where: { id: input.vehicleId, organizationId: options.organizationId },
  });
  if (!vehicle) {
    return { ok: false, error: "所选车辆不存在" };
  }

  const driver = await prisma.driver.findFirst({
    where: { id: input.driverId, organizationId: options.organizationId },
  });
  if (!driver) {
    return { ok: false, error: "所选司机不存在" };
  }

  if (action === "save_and_approve" && record.reviewStatus !== "PENDING") {
    return { ok: false, error: "仅待审核记录可保存并通过" };
  }
  if (action === "revoke_approval" && record.reviewStatus !== "APPROVED") {
    return { ok: false, error: "仅已通过记录可撤销通过" };
  }
  if (
    record.reviewStatus === "APPROVED" &&
    action === "save" &&
    !options.correctionNote?.trim()
  ) {
    return { ok: false, error: "更正已通过记录时必须填写更正说明" };
  }

  const duplicate = await findDuplicateRecord(
    input,
    options.organizationId,
    id,
  );
  const now = new Date();

  let reviewStatus = record.reviewStatus;
  let reviewerId = record.reviewerId;
  let reviewedAt = record.reviewedAt;
  let rejectReason = record.rejectReason;
  let correctionNote = record.correctionNote;

  if (action === "save_and_approve") {
    reviewStatus = "APPROVED";
    reviewerId = options.operatorId;
    reviewedAt = now;
    rejectReason = null;
  } else if (action === "revoke_approval") {
    reviewStatus = "PENDING";
    reviewerId = null;
    reviewedAt = null;
    rejectReason = null;
    correctionNote = null;
  } else if (record.reviewStatus === "APPROVED") {
    correctionNote = options.correctionNote?.trim() ?? null;
  }

  const updated = await prisma.chargeRecord.update({
    where: { id },
    data: {
      chargeDate: new Date(input.chargeDate),
      vehicleId: input.vehicleId,
      driverId: input.driverId,
      stationName: input.stationName.trim(),
      kwh: input.kwh,
      amount: input.amount,
      paymentMethod: input.paymentMethod,
      receiptImages: stringifyReceiptImages(input.receiptImages),
      note: input.note?.trim() || null,
      reviewStatus,
      rejectReason,
      reviewerId,
      reviewedAt,
      correctionNote,
      isPriceAlert: isPriceAlert(input.amount, input.kwh),
      isDuplicateAlert: Boolean(duplicate),
      lastModifiedById: options.operatorId,
      lastModifiedAt: now,
    },
  });

  return { ok: true, id: updated.id, reviewStatus: updated.reviewStatus };
}

export function formatFinanceRecordResponse(
  record: {
    receiptImages: string;
    vehicle: { plateNumber: string; model: string };
    driver: { name: string; phone: string };
  } & Record<string, unknown>,
) {
  return {
    ...record,
    receiptImages: parseReceiptImages(record.receiptImages),
  };
}
