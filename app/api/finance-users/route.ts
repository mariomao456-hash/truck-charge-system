import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import { hashPassword } from "@/lib/driver-utils";
import { formatFinanceUserResponse } from "@/lib/finance-user-utils";
import {
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";

export const runtime = "nodejs";

type CreateFinanceUserBody = {
  account?: string;
  password?: string;
};

function validateAccount(account: string) {
  const trimmed = account.trim();
  if (!trimmed) {
    return "请填写登录账号";
  }
  if (trimmed.length < 3) {
    return "登录账号至少 3 个字符";
  }
  return null;
}

function validatePassword(password: string, required = true) {
  const trimmed = password.trim();
  if (!trimmed) {
    return required ? "请设置登录密码" : null;
  }
  if (trimmed.length < 6) {
    return "登录密码至少 6 位";
  }
  return null;
}

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("无权访问财务账号列表", 403);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const users = await prisma.user.findMany({
      where: { organizationId, role: "FINANCE" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        account: true,
        displayPassword: true,
        status: true,
        createdAt: true,
      },
    });

    return jsonOk(users.map(formatFinanceUserResponse));
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("无权新增财务账号", 403);
  }

  const body = await parseJsonBody<CreateFinanceUserBody>(request);
  if (!body) {
    return jsonError("请求数据格式不正确");
  }

  const accountError = validateAccount(body.account ?? "");
  if (accountError) {
    return jsonError(accountError);
  }

  const passwordError = validatePassword(body.password ?? "", true);
  if (passwordError) {
    return jsonError(passwordError);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const account = body.account!.trim();
    const password = body.password!.trim();
    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        organizationId,
        account,
        password: passwordHash,
        displayPassword: password,
        role: "FINANCE",
        createdById: session.id,
      },
      select: {
        id: true,
        account: true,
        displayPassword: true,
        status: true,
        createdAt: true,
      },
    });

    return jsonOk(formatFinanceUserResponse(user), 201);
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    return jsonError("账号已存在，请更换后重试", 409);
  }
}
