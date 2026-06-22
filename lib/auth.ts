import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@/generated/prisma/client";
import {
  AUTH_ACCOUNT_COOKIE,
  AUTH_ORG_ID_COOKIE,
  AUTH_ORG_NAME_COOKIE,
  AUTH_ROLE_COOKIE,
  AUTH_USER_ID_COOKIE,
} from "@/lib/auth-config";

export type SessionUser = {
  id: string;
  account: string;
  role: UserRole;
  driverId: string | null;
  driverName: string | null;
  organizationId: string | null;
  organizationName: string | null;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const userId = cookieStore.get(AUTH_USER_ID_COOKIE)?.value;
  const role = cookieStore.get(AUTH_ROLE_COOKIE)?.value as UserRole | undefined;
  const account = cookieStore.get(AUTH_ACCOUNT_COOKIE)?.value;

  if (!userId || !role || !account) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      driver: true,
      organization: true,
    },
  });

  if (!user || user.status !== "ACTIVE") {
    return null;
  }

  if (user.role !== "SUPER_ADMIN") {
    if (!user.organizationId || !user.organization) {
      return null;
    }
    if (user.organization.status !== "ACTIVE") {
      return null;
    }
  }

  return {
    id: user.id,
    account: user.account,
    role: user.role,
    driverId: user.driverId,
    driverName: user.driver?.name ?? null,
    organizationId: user.organizationId,
    organizationName: user.organization?.name ?? null,
  };
}

export async function requireSessionUser(roles?: UserRole[]) {
  const user = await getSessionUser();
  if (!user) {
    return { user: null, error: "请先登录" as const };
  }
  if (roles && !roles.includes(user.role)) {
    return { user: null, error: "无权访问" as const };
  }
  return { user, error: null };
}
