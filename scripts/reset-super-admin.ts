import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

async function main() {
  const account = process.argv[2]?.trim() || "superadmin";
  const password = process.argv[3]?.trim();

  if (!password || password.length < 6) {
    console.error("用法: npx tsx scripts/reset-super-admin.ts <账号> <新密码>");
    console.error("示例: npx tsx scripts/reset-super-admin.ts superadmin MyStrongPass123");
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { account } });
  if (!existing) {
    console.error(`账号 ${account} 不存在，请用 create-super-admin.ts 创建。`);
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);
  await prisma.user.update({
    where: { account },
    data: {
      password: hash,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });

  const verified = await bcrypt.compare(
    password,
    (await prisma.user.findUnique({ where: { account } }))!.password,
  );

  console.log("超级管理员密码已重置");
  console.log(`账号: ${account}`);
  console.log(`密码验证: ${verified ? "成功" : "失败"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
