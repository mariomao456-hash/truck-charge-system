import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import { reviewChargeRecordsBatch, type ReviewAction } from "@/lib/review-utils";
import {
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type BatchReviewBody = {
  ids?: string[];
  action?: ReviewAction;
  rejectReason?: string;
};

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || !["FINANCE", "ADMIN"].includes(session.role)) {
    return jsonError("无权进行批量审核", 403);
  }

  const body = await parseJsonBody<BatchReviewBody>(request);
  if (!body?.action) {
    return jsonError("请指定审核操作");
  }

  const ids = body.ids?.filter((id) => id.trim()) ?? [];
  if (ids.length === 0) {
    return jsonError("请至少选择一条待审核记录");
  }

  if (body.action === "reject" && !body.rejectReason?.trim()) {
    return jsonError("批量驳回时必须填写原因");
  }

  try {
    const organizationId = requireOrganizationId(session);

    const ownedCount = await prisma.chargeRecord.count({
      where: { id: { in: ids }, organizationId },
    });
    if (ownedCount !== ids.length) {
      return jsonError("部分记录不存在或无权操作", 404);
    }

    const result = await reviewChargeRecordsBatch(ids, body.action, {
      rejectReason: body.rejectReason,
      reviewerId: session.id,
      organizationId,
    });

    if (result.succeeded === 0) {
      const firstError = result.results.find((item) => !item.ok)?.error;
      return jsonError(firstError ?? "批量审核失败", 409);
    }

    return jsonOk(result);
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}
