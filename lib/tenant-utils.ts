import type { UserRole } from "@/generated/prisma/client";
import type { SessionUser } from "@/lib/auth";

export class TenantAccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TenantAccessError";
  }
}

export function isSuperAdmin(role: UserRole) {
  return role === "SUPER_ADMIN";
}

export function isTenantRole(role: UserRole) {
  return role === "ADMIN" || role === "FINANCE" || role === "DRIVER";
}

/** 业务 API 必须绑定公司；超管不能直接操作业务数据 */
export function requireOrganizationId(user: SessionUser): string {
  if (isSuperAdmin(user.role)) {
    throw new TenantAccessError("平台账号请使用平台管理功能，不能操作公司业务数据");
  }
  if (!user.organizationId) {
    throw new TenantAccessError("当前账号未绑定公司，请联系平台管理员");
  }
  return user.organizationId;
}

export function withOrganizationId(
  organizationId: string,
): { organizationId: string } {
  return { organizationId };
}

export function mergeOrganizationWhere<T extends Record<string, unknown>>(
  organizationId: string,
  where: T,
): T & { organizationId: string } {
  return { ...where, organizationId };
}

export function assertRecordInOrganization(
  record: { organizationId: string } | null,
  organizationId: string,
  label = "记录",
) {
  if (!record) {
    return { ok: false as const, error: `${label}不存在`, status: 404 as const };
  }
  if (record.organizationId !== organizationId) {
    return { ok: false as const, error: `${label}不存在`, status: 404 as const };
  }
  return { ok: true as const };
}

export function hideSuperAdminFromUsers<T extends { role: UserRole }>(
  users: T[],
) {
  return users.filter((user) => user.role !== "SUPER_ADMIN");
}
