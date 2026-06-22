import type { UserRole } from "@/generated/prisma/client";

export const AUTH_USER_ID_COOKIE = "auth_user_id";
export const AUTH_ROLE_COOKIE = "auth_role";
export const AUTH_ACCOUNT_COOKIE = "auth_account";
export const AUTH_ORG_ID_COOKIE = "auth_org_id";
export const AUTH_ORG_NAME_COOKIE = "auth_org_name";

export const userRoleLabels: Record<UserRole, string> = {
  SUPER_ADMIN: "超级管理员",
  DRIVER: "司机",
  FINANCE: "财务",
  ADMIN: "管理员",
};

type RouteRule = {
  prefix: string;
  roles: UserRole[];
};

export const protectedRouteRules: RouteRule[] = [
  { prefix: "/platform", roles: ["SUPER_ADMIN"] },
  { prefix: "/api/platform", roles: ["SUPER_ADMIN"] },
  { prefix: "/review", roles: ["FINANCE", "ADMIN"] },
  { prefix: "/reports", roles: ["FINANCE", "ADMIN"] },
  { prefix: "/trucks", roles: ["ADMIN"] },
  { prefix: "/drivers", roles: ["ADMIN"] },
  { prefix: "/finance-users", roles: ["ADMIN"] },
  { prefix: "/api/finance-users", roles: ["ADMIN"] },
  { prefix: "/api/export", roles: ["FINANCE", "ADMIN"] },
  { prefix: "/api/stats", roles: ["FINANCE", "ADMIN"] },
  { prefix: "/api/charge-records/batch-review", roles: ["FINANCE", "ADMIN"] },
  { prefix: "/api/vehicles", roles: ["ADMIN", "FINANCE"] },
  { prefix: "/api/drivers", roles: ["ADMIN", "FINANCE"] },
  { prefix: "/charging/vehicles", roles: ["DRIVER", "ADMIN"] },
  { prefix: "/api/driver-vehicles", roles: ["DRIVER", "ADMIN"] },
  { prefix: "/charging/mine", roles: ["DRIVER", "ADMIN"] },
  { prefix: "/charging/", roles: ["DRIVER", "ADMIN"] },
];

export function getRequiredRoles(pathname: string): UserRole[] | null {
  if (pathname === "/charging") {
    return ["DRIVER", "ADMIN", "FINANCE"];
  }

  for (const rule of protectedRouteRules) {
    if (pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)) {
      return rule.roles;
    }
  }

  return null;
}

export function canAccessRoute(pathname: string, role: UserRole | null) {
  const requiredRoles = getRequiredRoles(pathname);
  if (!requiredRoles) {
    return true;
  }
  if (!role) {
    return false;
  }
  return requiredRoles.includes(role);
}

export function getNavItemsForRole(role: UserRole | null) {
  const allItems = [
    { href: "/", label: "首页" },
    { href: "/platform", label: "平台管理", roles: ["SUPER_ADMIN"] as UserRole[] },
    { href: "/charging", label: "充电记录", roles: ["DRIVER", "ADMIN", "FINANCE"] as UserRole[] },
    { href: "/review", label: "财务审核", roles: ["FINANCE", "ADMIN"] as UserRole[] },
    { href: "/trucks", label: "车辆管理", roles: ["ADMIN"] as UserRole[] },
    { href: "/drivers", label: "司机管理", roles: ["ADMIN"] as UserRole[] },
    { href: "/finance-users", label: "财务账号", roles: ["ADMIN"] as UserRole[] },
    { href: "/reports", label: "费用报表", roles: ["FINANCE", "ADMIN"] as UserRole[] },
  ];

  if (!role) {
    return allItems.filter((item) => item.href === "/");
  }

  return allItems.filter((item) => {
    if (!item.roles) {
      return true;
    }
    return item.roles.includes(role);
  });
}
