import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

async function main() {
  const account = process.argv[2]?.trim() || "superadmin";
  const password = process.argv[3]?.trim();

  if (!password || password.length < 6) {
    console.error("用法: npx tsx scripts/create-super-admin.ts <账号> <密码>");
    console.error("示例: npx tsx scripts/create-super-admin.ts superadmin MyStrongPass123");
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { account } });
  if (existing) {
    console.log(`账号 ${account} 已存在，无需重复创建。`);
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      account,
      password: hash,
      role: "SUPER_ADMIN",
    },
  });

  console.log("超级管理员创建成功");
  console.log(`账号: ${account}`);
  console.log("请妥善保管密码，登录后访问 /platform");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
