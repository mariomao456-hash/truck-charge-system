import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-utils";
import { requireSessionUser } from "@/lib/auth";
import type { OrganizationStatus } from "@/generated/prisma/client";

export async function GET() {
  const auth = await requireSessionUser(["SUPER_ADMIN"]);
  if (!auth.user) {
    return jsonError(auth.error ?? "请先登录", 401);
  }

  const organizations = await prisma.organization.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      users: {
        where: { role: "ADMIN" },
        select: { account: true, displayPassword: true, status: true },
        take: 1,
      },
      _count: {
        select: {
          users: true,
          drivers: true,
          vehicles: true,
          chargeRecords: true,
        },
      },
    },
  });

  return jsonOk(
    organizations.map((org) => ({
      id: org.id,
      name: org.name,
      contactName: org.contactName,
      contactPhone: org.contactPhone,
      status: org.status,
      createdAt: org.createdAt,
      adminAccount: org.users[0]?.account ?? null,
      adminPassword: org.users[0]?.displayPassword ?? null,
      adminStatus: org.users[0]?.status ?? null,
      _count: org._count,
    })),
  );
}

type CreateOrganizationBody = {
  name?: string;
  contactName?: string;
  contactPhone?: string;
};

export async function POST(request: Request) {
  const auth = await requireSessionUser(["SUPER_ADMIN"]);
  if (!auth.user) {
    return jsonError(auth.error ?? "请先登录", 401);
  }

  const body = await parseJsonBody<CreateOrganizationBody>(request);
  if (!body?.name?.trim()) {
    return jsonError("请填写公司名称");
  }

  const organization = await prisma.organization.create({
    data: {
      name: body.name.trim(),
      contactName: body.contactName?.trim() || null,
      contactPhone: body.contactPhone?.trim() || null,
    },
  });

  return jsonOk(organization, 201);
}

type UpdateOrganizationBody = {
  status?: OrganizationStatus;
};

export async function PATCH(request: Request) {
  const auth = await requireSessionUser(["SUPER_ADMIN"]);
  if (!auth.user) {
    return jsonError(auth.error ?? "请先登录", 401);
  }

  const body = await parseJsonBody<UpdateOrganizationBody & { id?: string }>(
    request,
  );
  if (!body?.id || !body.status) {
    return jsonError("请指定公司与状态");
  }

  const organization = await prisma.organization.update({
    where: { id: body.id },
    data: { status: body.status },
  });

  return jsonOk(organization);
}
