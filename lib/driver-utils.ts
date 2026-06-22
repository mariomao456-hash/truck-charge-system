import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function syncDriverVehicles(
  driverId: string,
  vehicleIds: string[],
) {
  const uniqueIds = [...new Set(vehicleIds)];

  if (uniqueIds.length > 0) {
    const vehicles = await prisma.vehicle.findMany({
      where: {
        id: { in: uniqueIds },
        status: "ACTIVE",
      },
    });

    if (vehicles.length !== uniqueIds.length) {
      throw new Error("部分所选车辆不存在或已停用");
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.driverVehicle.deleteMany({ where: { driverId } });

    if (uniqueIds.length > 0) {
      await tx.driverVehicle.createMany({
        data: uniqueIds.map((vehicleId) => ({ driverId, vehicleId })),
      });
    }
  });
}

export function formatDriverResponse(
  driver: {
    id: string;
    name: string;
    phone: string;
    fleet: string;
    status: "ACTIVE" | "INACTIVE";
    createdAt: Date;
    driverVehicles: Array<{
      vehicle: {
        id: string;
        plateNumber: string;
        model: string;
      };
    }>;
    user: { account: string; displayPassword: string | null } | null;
  },
) {
  return {
    id: driver.id,
    name: driver.name,
    phone: driver.phone,
    fleet: driver.fleet,
    status: driver.status,
    createdAt: driver.createdAt,
    account: driver.user?.account ?? driver.phone,
    password: driver.user?.displayPassword ?? "—",
    vehicleIds: driver.driverVehicles.map((link) => link.vehicle.id),
    vehicles: driver.driverVehicles.map((link) => ({
      id: link.vehicle.id,
      plateNumber: link.vehicle.plateNumber,
      model: link.vehicle.model,
    })),
  };
}

export const driverInclude = {
  driverVehicles: {
    include: {
      vehicle: true,
    },
  },
  user: {
    select: {
      account: true,
      displayPassword: true,
    },
  },
} as const;
