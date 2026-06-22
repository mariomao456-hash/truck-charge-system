import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import {
  requireOrganizationId,
  TenantAccessError,
} from "@/lib/tenant-utils";

export async function GET() {
  const session = await getSessionUser();
  if (!session?.driverId) {
    return jsonError("仅司机账号可查看常用车辆", 403);
  }

  try {
    requireOrganizationId(session);

    const links = await prisma.driverVehicle.findMany({
      where: { driverId: session.driverId },
      include: {
        vehicle: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return jsonOk(
      links
        .filter((link) => link.vehicle.status === "ACTIVE")
        .map((link) => ({
          vehicleId: link.vehicleId,
          plateNumber: link.vehicle.plateNumber,
          model: link.vehicle.model,
          fleet: link.vehicle.fleet,
        })),
    );
  } catch (error) {
    if (error instanceof TenantAccessError) {
      return jsonError(error.message, 403);
    }
    throw error;
  }
}
