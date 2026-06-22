import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import {
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";
import type { VehicleStatus } from "@/generated/prisma/client";

type VehicleBody = {
  plateNumber?: string;
  model?: string;
  fleet?: string;
  status?: VehicleStatus;
};

function validateVehicle(body: VehicleBody, partial = false) {
  if (!partial || body.plateNumber !== undefined) {
    if (!body.plateNumber?.trim()) {
      return "请填写车牌号";
    }
  }
  if (!partial || body.model !== undefined) {
    if (!body.model?.trim()) {
      return "请填写车型";
    }
  }
  if (!partial || body.fleet !== undefined) {
    if (!body.fleet?.trim()) {
      return "请填写所属车队";
    }
  }
  return null;
}

export async function GET() {
  const session = await getSessionUser();
  if (!session || !["ADMIN", "FINANCE"].includes(session.role)) {
    return jsonError("无权访问车辆列表", 403);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const vehicles = await prisma.vehicle.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
    });
    return jsonOk(vehicles);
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
    return jsonError("无权新增车辆", 403);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const body = await parseJsonBody<VehicleBody>(request);
    if (!body) {
      return jsonError("请求数据格式不正确");
    }

    const validationError = validateVehicle(body);
    if (validationError) {
      return jsonError(validationError);
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        organizationId,
        plateNumber: body.plateNumber!.trim(),
        model: body.model!.trim(),
        fleet: body.fleet!.trim(),
        status: body.status ?? "ACTIVE",
      },
    });
    return jsonOk(vehicle, 201);
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    return jsonError("车牌号已存在，请检查后重试", 409);
  }
}
