import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import {
  formatReviewRecordResponse,
  reviewChargeRecord,
  type ReviewAction,
} from "@/lib/review-utils";
import {
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";

export const runtime = "nodejs";

type ReviewBody = {
  action?: ReviewAction;
  rejectReason?: string;
};

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSessionUser();
  if (!session || !["FINANCE", "ADMIN"].includes(session.role)) {
    return jsonError("无权进行审核", 403);
  }

  const { id } = await context.params;
  const body = await parseJsonBody<ReviewBody>(request);

  if (!body?.action) {
    return jsonError("请指定审核操作");
  }

  try {
    const organizationId = requireOrganizationId(session);

    const result = await reviewChargeRecord(id, body.action, {
      rejectReason: body.rejectReason,
      reviewerId: session.id,
      organizationId,
    });

    if (!result.ok) {
      const status = result.error.includes("不存在") ? 404 : 409;
      return jsonError(result.error, status);
    }

    const updated = await prisma.chargeRecord.findUniqueOrThrow({
      where: { id },
      include: { vehicle: true, driver: true },
    });

    return jsonOk(formatReviewRecordResponse(updated));
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}
