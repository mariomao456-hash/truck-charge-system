import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { DRIVER_SESSION_COOKIE } from "@/lib/driver-session";

type SessionBody = {
  driverId?: string;
};

export async function GET() {
  const cookieStore = await cookies();
  const driverId = cookieStore.get(DRIVER_SESSION_COOKIE)?.value;

  if (!driverId) {
    return jsonOk({ driver: null });
  }

  const driver = await prisma.driver.findUnique({
    where: { id: driverId },
  });

  if (!driver || driver.status !== "ACTIVE") {
    return jsonOk({ driver: null });
  }

  return jsonOk({ driver });
}

export async function POST(request: Request) {
  const body = await parseJsonBody<SessionBody>(request);
  if (!body?.driverId) {
    return jsonError("请选择司机");
  }

  const driver = await prisma.driver.findUnique({
    where: { id: body.driverId },
  });

  if (!driver || driver.status !== "ACTIVE") {
    return jsonError("所选司机不存在或已离职");
  }

  const cookieStore = await cookies();
  cookieStore.set(DRIVER_SESSION_COOKIE, driver.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return jsonOk({ driver });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(DRIVER_SESSION_COOKIE);
  return jsonOk({ cleared: true });
}
