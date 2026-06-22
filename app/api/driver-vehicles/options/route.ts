import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import {
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return jsonError("请先登录", 401);
  }

  try {
    const organizationId = requireOrganizationId(session);
    const driverId = session.driverId;

    const vehicles = await prisma.vehicle.findMany({
      where: { organizationId, status: "ACTIVE" },
      orderBy: { plateNumber: "asc" },
    });

    if (!driverId) {
      return jsonOk({ linkedIds: [], vehicles });
    }

    const links = await prisma.driverVehicle.findMany({
      where: { driverId },
      select: { vehicleId: true },
    });

    return jsonOk({
      linkedIds: links.map((link) => link.vehicleId),
      vehicles,
    });
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}
