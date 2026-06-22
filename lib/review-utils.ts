import { prisma } from "@/lib/prisma";
import { parseReceiptImages } from "@/lib/charge-record-utils";
import type { ReviewStatus } from "@/generated/prisma/client";

export type ReviewAction = "approve" | "reject";

export type ReviewOneResult =
  | { ok: true; id: string; reviewStatus: ReviewStatus }
  | { ok: false; id: string; error: string };

export async function reviewChargeRecord(
  id: string,
  action: ReviewAction,
  options?: {
    rejectReason?: string;
    reviewerId?: string;
    organizationId?: string;
  },
): Promise<ReviewOneResult> {
  const record = await prisma.chargeRecord.findUnique({ where: { id } });
  if (!record) {
    return { ok: false, id, error: "充电记录不存在" };
  }
  if (
    options?.organizationId &&
    record.organizationId !== options.organizationId
  ) {
    return { ok: false, id, error: "充电记录不存在" };
  }
  if (record.reviewStatus !== "PENDING") {
    return { ok: false, id, error: "该记录已审核，无法重复操作" };
  }

  const reviewedAt = new Date();

  if (action === "reject") {
    const rejectReason = options?.rejectReason?.trim();
    if (!rejectReason) {
      return { ok: false, id, error: "驳回时必须填写原因" };
    }

    await prisma.chargeRecord.update({
      where: { id },
      data: {
        reviewStatus: "REJECTED",
        rejectReason,
        reviewedAt,
        reviewerId: options?.reviewerId ?? null,
      },
    });

    return { ok: true, id, reviewStatus: "REJECTED" };
  }

  await prisma.chargeRecord.update({
    where: { id },
    data: {
      reviewStatus: "APPROVED",
      rejectReason: null,
      reviewedAt,
      reviewerId: options?.reviewerId ?? null,
    },
  });

  return { ok: true, id, reviewStatus: "APPROVED" };
}

export async function reviewChargeRecordsBatch(
  ids: string[],
  action: ReviewAction,
  options?: {
    rejectReason?: string;
    reviewerId?: string;
    organizationId?: string;
  },
) {
  const uniqueIds = [...new Set(ids)];
  const results: ReviewOneResult[] = [];

  for (const id of uniqueIds) {
    results.push(await reviewChargeRecord(id, action, options));
  }

  const succeeded = results.filter((item) => item.ok).length;
  const failed = results.length - succeeded;

  return { succeeded, failed, results };
}

export function formatReviewRecordResponse(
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
