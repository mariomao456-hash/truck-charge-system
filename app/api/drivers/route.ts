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

function validateDriver(body: DriverBody, partial = false) {
  if (!partial || body.name !== undefined) {
    if (!body.name?.trim()) {
      return "请填写司机姓名";
    }
  }
  if (!partial || body.phone !== undefined) {
    if (!body.phone?.trim()) {
      return "请填写手机号";
    }
    if (!/^1\d{10}$/.test(body.phone.trim())) {
      return "手机号格式不正确";
    }
  }
  if (!partial || body.fleet !== undefined) {
    if (!body.fleet?.trim()) {
      return "请填写所属车队";
    }
  }
  if (!partial && !body.password?.trim()) {
    return "请设置登录密码";
  }
  if (
    body.password !== undefined &&
    body.password.trim() &&
    body.password.trim().length < 6
  ) {
    return "登录密码至少 6 位";
  }
  return null;
}

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session || !["ADMIN", "FINANCE"].includes(session.role)) {
      return jsonError("无权访问司机列表", 403);
    }
    const organizationId = requireOrganizationId(session);

    const drivers = await prisma.driver.findMany({
      where: { organizationId },
      include: driverInclude,
      orderBy: { createdAt: "desc" },
    });

    return jsonOk(drivers.map(formatDriverResponse));
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    console.error("GET /api/drivers failed:", error);
    const message =
      error instanceof Error ? error.message : "加载司机列表失败";
    return jsonError(message, 500);
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("无权新增司机", 403);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const body = await parseJsonBody<DriverBody>(request);
    if (!body) {
      return jsonError("请求数据格式不正确");
    }

    const validationError = validateDriver(body);
    if (validationError) {
      return jsonError(validationError);
    }

    const phone = body.phone!.trim();
    const password = body.password!.trim();
    const vehicleIds = body.vehicleIds ?? [];
    const passwordHash = await hashPassword(password);

    const createdDriver = await prisma.$transaction(async (tx) => {
      const driver = await tx.driver.create({
        data: {
          organizationId,
          name: body.name!.trim(),
          phone,
          fleet: body.fleet!.trim(),
          status: body.status ?? "ACTIVE",
        },
      });

      await tx.user.create({
        data: {
          organizationId,
          account: phone,
          password: passwordHash,
          displayPassword: password,
          role: "DRIVER",
          driverId: driver.id,
        },
      });

      return driver;
    });

    if (vehicleIds.length > 0) {
      await syncDriverVehicles(createdDriver.id, vehicleIds);
    }

    const driver = await prisma.driver.findUniqueOrThrow({
      where: { id: createdDriver.id },
      include: driverInclude,
    });

    return jsonOk(formatDriverResponse(driver), 201);
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    console.error("POST /api/drivers failed:", error);
    const message =
      error instanceof Error ? error.message : "新增司机失败，请检查后重试";
    if (message.includes("Unique constraint")) {
      return jsonError("手机号或登录账号已存在，请检查后重试", 409);
    }
    return jsonError(message, 500);
  }
}
