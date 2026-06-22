import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import {
  assertRecordInOrganization,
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

type RouteContext = {
  params: Promise<{ id: string }>;
};

function validateVehicle(body: VehicleBody) {
  if (body.plateNumber !== undefined && !body.plateNumber.trim()) {
    return "请填写车牌号";
  }
  if (body.model !== undefined && !body.model.trim()) {
    return "请填写车型";
  }
  if (body.fleet !== undefined && !body.fleet.trim()) {
    return "请填写所属车队";
  }
  return null;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getSessionUser();
  if (!session || !["ADMIN", "FINANCE"].includes(session.role)) {
    return jsonError("无权访问车辆详情", 403);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const { id } = await context.params;
    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    const check = assertRecordInOrganization(vehicle, organizationId, "车辆");
    if (!check.ok) {
      return jsonError(check.error, check.status);
    }
    return jsonOk(vehicle);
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
    return jsonError("无权编辑车辆", 403);
  }

  const { id } = await context.params;
  const body = await parseJsonBody<VehicleBody>(request);
  if (!body) {
    return jsonError("请求数据格式不正确");
  }

  const validationError = validateVehicle(body);
  if (validationError) {
    return jsonError(validationError);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const existing = await prisma.vehicle.findUnique({ where: { id } });
    const check = assertRecordInOrganization(existing, organizationId, "车辆");
    if (!check.ok) {
      return jsonError(check.error, check.status);
    }

    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        ...(body.plateNumber !== undefined
          ? { plateNumber: body.plateNumber.trim() }
          : {}),
        ...(body.model !== undefined ? { model: body.model.trim() } : {}),
        ...(body.fleet !== undefined ? { fleet: body.fleet.trim() } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      },
    });
    return jsonOk(vehicle);
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    return jsonError("更新失败，车辆不存在或车牌号重复", 409);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("无权删除车辆", 403);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const { id } = await context.params;

    const existing = await prisma.vehicle.findUnique({ where: { id } });
    const check = assertRecordInOrganization(existing, organizationId, "车辆");
    if (!check.ok) {
      return jsonError(check.error, check.status);
    }

    const recordCount = await prisma.chargeRecord.count({
      where: { vehicleId: id },
    });
    if (recordCount > 0) {
      return jsonError("该车辆已有充电记录，无法删除", 409);
    }

    await prisma.vehicle.delete({ where: { id } });
    return jsonOk({ id });
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    return jsonError("车辆不存在", 404);
  }
}
