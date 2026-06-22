import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import {
  AUTH_ACCOUNT_COOKIE,
  AUTH_ORG_ID_COOKIE,
  AUTH_ORG_NAME_COOKIE,
  AUTH_ROLE_COOKIE,
  AUTH_USER_ID_COOKIE,
} from "@/lib/auth-config";
import { DRIVER_SESSION_COOKIE } from "@/lib/driver-session";

type LoginBody = {
  account?: string;
  password?: string;
};

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};

export async function POST(request: Request) {
  const body = await parseJsonBody<LoginBody>(request);
  if (!body?.account?.trim() || !body.password) {
    return jsonError("请输入账号和密码");
  }

  const user = await prisma.user.findUnique({
    where: { account: body.account.trim() },
    include: { driver: true, organization: true },
  });

  if (!user || user.status !== "ACTIVE") {
    return jsonError("账号或密码错误", 401);
  }

  if (user.role !== "SUPER_ADMIN") {
    if (!user.organization || user.organization.status !== "ACTIVE") {
      return jsonError("所属公司已停用，请联系平台管理员", 403);
    }
  }

  const matched = await bcrypt.compare(body.password, user.password);
  if (!matched) {
    return jsonError("账号或密码错误", 401);
  }

  const cookieStore = await cookies();
  cookieStore.set(AUTH_USER_ID_COOKIE, user.id, cookieOptions);
  cookieStore.set(AUTH_ROLE_COOKIE, user.role, cookieOptions);
  cookieStore.set(AUTH_ACCOUNT_COOKIE, user.account, cookieOptions);

  if (user.organizationId && user.organization) {
    cookieStore.set(AUTH_ORG_ID_COOKIE, user.organizationId, cookieOptions);
    cookieStore.set(AUTH_ORG_NAME_COOKIE, user.organization.name, cookieOptions);
  } else {
    cookieStore.delete(AUTH_ORG_ID_COOKIE);
    cookieStore.delete(AUTH_ORG_NAME_COOKIE);
  }

  if (user.role === "DRIVER" && user.driverId) {
    cookieStore.set(DRIVER_SESSION_COOKIE, user.driverId, {
      ...cookieOptions,
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return jsonOk({
    user: {
      id: user.id,
      account: user.account,
      role: user.role,
      driverName: user.driver?.name ?? null,
      organizationId: user.organizationId,
      organizationName: user.organization?.name ?? null,
    },
  });
}
