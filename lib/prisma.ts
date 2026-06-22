import path from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { Prisma, PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaSchemaSignature: string | undefined;
};

function resolveDatabaseUrl() {
  const configured = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
  if (!configured.startsWith("file:")) {
    return configured;
  }

  const filePath = configured.slice("file:".length);
  if (path.isAbsolute(filePath)) {
    return configured;
  }

  return `file:${path.join(process.cwd(), filePath.replace(/^\.\//, ""))}`;
}

function getPrismaSchemaSignature() {
  return Object.values(Prisma.UserScalarFieldEnum).join(",");
}

function createPrismaClient() {
  const adapter = new PrismaBetterSqlite3({
    url: resolveDatabaseUrl(),
  });
  return new PrismaClient({ adapter });
}

function getPrismaClient() {
  const schemaSignature = getPrismaSchemaSignature();
  const cached = globalForPrisma.prisma;

  if (
    cached &&
    globalForPrisma.prismaSchemaSignature === schemaSignature &&
    typeof cached.driver?.findMany === "function" &&
    typeof cached.driverVehicle?.deleteMany === "function"
  ) {
    return cached;
  }

  const client = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
    globalForPrisma.prismaSchemaSignature = schemaSignature;
  }
  return client;
}

export const prisma = getPrismaClient();
