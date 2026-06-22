import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { UserRole } from "@/generated/prisma/client";
import { canAccessRoute } from "@/lib/auth-config";

const publicPaths = ["/login", "/api/auth/login", "/api/auth/session"];

function isPublicPath(pathname: string) {
  return publicPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/uploads/") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const role = request.cookies.get("auth_role")?.value as UserRole | undefined;
  const userId = request.cookies.get("auth_user_id")?.value;

  if (!userId || !role) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ ok: false, error: "请先登录" }, { status: 401 });
    }

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!canAccessRoute(pathname, role)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ ok: false, error: "无权访问" }, { status: 403 });
    }

    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
