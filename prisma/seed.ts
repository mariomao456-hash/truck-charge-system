import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

async function main() {
  await prisma.chargeRecord.deleteMany();
  await prisma.driverVehicle.deleteMany();
  await prisma.user.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.organization.deleteMany();

  const [org1, org2] = await Promise.all([
    prisma.organization.create({
      data: {
        name: "演示运输一公司",
        contactName: "张经理",
        contactPhone: "13900001111",
      },
    }),
    prisma.organization.create({
      data: {
        name: "演示运输二公司",
        contactName: "李经理",
        contactPhone: "13900002222",
      },
    }),
  ]);

  await prisma.user.create({
    data: {
      account: "superadmin",
      password: await hashPassword("super123"),
      role: "SUPER_ADMIN",
    },
  });

  await prisma.user.createMany({
    data: [
      {
        organizationId: org1.id,
        account: "admin@demo1",
        password: await hashPassword("admin123"),
        displayPassword: "admin123",
        role: "ADMIN",
      },
      {
        organizationId: org1.id,
        account: "finance@demo1",
        password: await hashPassword("finance123"),
        displayPassword: "finance123",
        role: "FINANCE",
      },
      {
        organizationId: org2.id,
        account: "admin@demo2",
        password: await hashPassword("admin123"),
        displayPassword: "admin123",
        role: "ADMIN",
      },
    ],
  });

  const org1Vehicles = await Promise.all([
    prisma.vehicle.create({
      data: {
        organizationId: org1.id,
        plateNumber: "粤B12345",
        model: "解放J7纯电重卡",
        fleet: "华南一队",
      },
    }),
    prisma.vehicle.create({
      data: {
        organizationId: org1.id,
        plateNumber: "粤B67890",
        model: "比亚迪T8纯电重卡",
        fleet: "华南一队",
      },
    }),
    prisma.vehicle.create({
      data: {
        organizationId: org2.id,
        plateNumber: "粤B12345",
        model: "陕汽德龙纯电重卡",
        fleet: "华北一队",
      },
    }),
  ]);

  const org1Driver = await prisma.driver.create({
    data: {
      organizationId: org1.id,
      name: "张三",
      phone: "13800001111",
      fleet: "华南一队",
    },
  });

  await prisma.driver.create({
    data: {
      organizationId: org1.id,
      name: "李四",
      phone: "13800002222",
      fleet: "华南一队",
    },
  });

  await prisma.user.create({
    data: {
      organizationId: org1.id,
      account: org1Driver.phone,
      password: await hashPassword("driver123"),
      displayPassword: "driver123",
      role: "DRIVER",
      driverId: org1Driver.id,
    },
  });

  await prisma.driverVehicle.createMany({
    data: [
      { driverId: org1Driver.id, vehicleId: org1Vehicles[0].id },
      { driverId: org1Driver.id, vehicleId: org1Vehicles[1].id },
    ],
  });

  console.log("多租户种子数据写入完成：");
  console.log("- 公司 2 家（演示运输一公司 / 演示运输二公司）");
  console.log("- 超管 superadmin / super123");
  console.log("- 公司一 admin@demo1 / admin123，finance@demo1 / finance123");
  console.log("- 公司一司机 13800001111 / driver123");
  console.log("- 公司二 admin@demo2 / admin123");
  console.log("- 注意：两公司可有相同车牌（租户内唯一）");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
