import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import {
  driverInclude,
  formatDriverResponse,
  hashPassword,
  syncDriverVehicles,
} from "@/lib/driver-utils";
import {
  assertRecordInOrganization,
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";
import type { DriverStatus } from "@/generated/prisma/client";

export const runtime = "nodejs";

type DriverBody = {
  name?: string;
  phone?: string;
  fleet?: string;
  status?: DriverStatus;
  password?: string;
  vehicleIds?: string[];
};

type RouteContext = {
  params: Promise<{ id: string }>;
};

function validateDriver(body: DriverBody) {
  if (body.name !== undefined && !body.name.trim()) {
    return "请填写司机姓名";
  }
  if (body.phone !== undefined) {
    if (!body.phone.trim()) {
      return "请填写手机号";
    }
    if (!/^1\d{10}$/.test(body.phone.trim())) {
      return "手机号格式不正确";
    }
  }
  if (body.fleet !== undefined && !body.fleet.trim()) {
    return "请填写所属车队";
  }
  if (body.password !== undefined && body.password.trim() && body.password.trim().length < 6) {
    return "登录密码至少 6 位";
  }
  return null;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getSessionUser();
  if (!session || !["ADMIN", "FINANCE"].includes(session.role)) {
    return jsonError("无权访问司机详情", 403);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const { id } = await context.params;
    const driver = await prisma.driver.findUnique({
      where: { id },
      include: driverInclude,
    });

    const check = assertRecordInOrganization(driver, organizationId, "司机");
    if (!check.ok) {
      return jsonError(check.error, check.status);
    }

    return jsonOk(formatDriverResponse(driver!));
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}

export async function PUT(request: Request, context: RouteContext) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("无权编辑司机", 403);
  }

  const { id } = await context.params;
  const body = await parseJsonBody<DriverBody>(request);
  if (!body) {
    return jsonError("请求数据格式不正确");
  }

  const validationError = validateDriver(body);
  if (validationError) {
    return jsonError(validationError);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const existing = await prisma.driver.findUnique({
      where: { id },
      include: { user: true },
    });

    const check = assertRecordInOrganization(existing, organizationId, "司机");
    if (!check.ok) {
      return jsonError(check.error, check.status);
    }

    const existingDriver = existing!;

    const passwordHash = body.password?.trim()
      ? await hashPassword(body.password.trim())
      : null;

    await prisma.$transaction(async (tx) => {
      await tx.driver.update({
        where: { id },
        data: {
          ...(body.name !== undefined ? { name: body.name.trim() } : {}),
          ...(body.phone !== undefined ? { phone: body.phone.trim() } : {}),
          ...(body.fleet !== undefined ? { fleet: body.fleet.trim() } : {}),
          ...(body.status !== undefined ? { status: body.status } : {}),
        },
      });

      if (existingDriver.user) {
        await tx.user.update({
          where: { id: existingDriver.user.id },
          data: {
            ...(body.phone !== undefined ? { account: body.phone.trim() } : {}),
            ...(passwordHash
              ? {
                  password: passwordHash,
                  displayPassword: body.password!.trim(),
                }
              : {}),
          },
        });
      } else if (body.phone !== undefined && passwordHash) {
        await tx.user.create({
          data: {
            organizationId,
            account: body.phone.trim(),
            password: passwordHash,
            displayPassword: body.password!.trim(),
            role: "DRIVER",
            driverId: id,
          },
        });
      }
    });

    if (body.vehicleIds !== undefined) {
      await syncDriverVehicles(id, body.vehicleIds);
    }

    const driver = await prisma.driver.findUniqueOrThrow({
      where: { id },
      include: driverInclude,
    });

    return jsonOk(formatDriverResponse(driver));
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    const message =
      error instanceof Error ? error.message : "更新失败，请检查后重试";
    return jsonError(message, 409);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("无权删除司机", 403);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const { id } = await context.params;

    const existing = await prisma.driver.findUnique({ where: { id } });
    const check = assertRecordInOrganization(existing, organizationId, "司机");
    if (!check.ok) {
      return jsonError(check.error, check.status);
    }

    const recordCount = await prisma.chargeRecord.count({
      where: { driverId: id },
    });
    if (recordCount > 0) {
      return jsonError("该司机已有充电记录，无法删除", 409);
    }

    await prisma.user.deleteMany({ where: { driverId: id } });
    await prisma.driver.delete({ where: { id } });
    return jsonOk({ id });
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    return jsonError("司机不存在", 404);
  }
}
