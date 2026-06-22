import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import { hashPassword } from "@/lib/driver-utils";
import { formatFinanceUserResponse } from "@/lib/finance-user-utils";
import {
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";
import type { UserStatus } from "@/generated/prisma/client";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type UpdateFinanceUserBody = {
  password?: string;
  status?: UserStatus;
};

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("无权修改财务账号", 403);
  }

  const { id } = await context.params;
  const body = await parseJsonBody<UpdateFinanceUserBody>(request);
  if (!body) {
    return jsonError("请求数据格式不正确");
  }

  if (body.password !== undefined && body.password.trim().length < 6) {
    return jsonError("登录密码至少 6 位");
  }

  if (
    body.status !== undefined &&
    body.status !== "ACTIVE" &&
    body.status !== "INACTIVE"
  ) {
    return jsonError("无效的状态");
  }

  if (body.password === undefined && body.status === undefined) {
    return jsonError("请指定要修改的内容");
  }

  try {
    const organizationId = requireOrganizationId(session);
    const existing = await prisma.user.findUnique({ where: { id } });

    if (!existing || existing.role !== "FINANCE") {
      return jsonError("财务账号不存在", 404);
    }

    if (existing.organizationId !== organizationId) {
      return jsonError("财务账号不存在", 404);
    }

    if (existing.id === session.id && body.status === "INACTIVE") {
      return jsonError("不能停用自己的账号", 409);
    }

    const passwordHash = body.password?.trim()
      ? await hashPassword(body.password.trim())
      : null;

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(passwordHash
          ? {
              password: passwordHash,
              displayPassword: body.password!.trim(),
            }
          : {}),
      },
      select: {
        id: true,
        account: true,
        displayPassword: true,
        status: true,
        createdAt: true,
      },
    });

    return jsonOk(formatFinanceUserResponse(user));
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}
