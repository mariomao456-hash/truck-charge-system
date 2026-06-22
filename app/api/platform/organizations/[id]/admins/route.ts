import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { requireSessionUser } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type CreateAdminBody = {
  account?: string;
  password?: string;
  displayName?: string;
};

async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireSessionUser(["SUPER_ADMIN"]);
  if (!auth.user) {
    return jsonError(auth.error ?? "请先登录", 401);
  }

  const { id: organizationId } = await context.params;
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
  });
  if (!organization) {
    return jsonError("公司不存在", 404);
  }

  const body = await parseJsonBody<CreateAdminBody>(request);
  const account = body?.account?.trim();
  const password = body?.password?.trim();

  if (!account) {
    return jsonError("请填写管理员账号");
  }
  if (!password || password.length < 6) {
    return jsonError("密码至少 6 位");
  }

  const existingAdmin = await prisma.user.findFirst({
    where: { organizationId, role: "ADMIN" },
  });
  if (existingAdmin) {
    return jsonError("该公司已有管理员，请在公司内自行管理账号", 409);
  }

  try {
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        organizationId,
        account,
        password: passwordHash,
        displayPassword: password,
        role: "ADMIN",
        createdById: auth.user.id,
      },
    });

    return jsonOk(
      {
        id: user.id,
        account: user.account,
        role: user.role,
        organizationId: user.organizationId,
        initialPassword: password,
      },
      201,
    );
  } catch {
    return jsonError("账号已存在，请更换账号", 409);
  }
}
