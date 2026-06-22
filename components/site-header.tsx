"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getNavItemsForRole } from "@/lib/auth-config";

type SessionUser = {
  id: string;
  account: string;
  role: "SUPER_ADMIN" | "DRIVER" | "FINANCE" | "ADMIN";
  roleLabel: string;
  driverName: string | null;
  organizationName: string | null;
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

type SiteHeaderProps = {
  showNav?: boolean;
};

function isNavActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({ showNav = true }: SiteHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const loadSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/session");
      const result = (await response.json()) as ApiResponse<{
        user: SessionUser | null;
      }>;
      setUser(result.data?.user ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  }

  const navItems = getNavItemsForRole(user?.role ?? null);

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-700">
            Truck Charge
          </p>
          <h1 className="truncate text-base font-semibold text-zinc-900 sm:text-lg">
            新能源重卡充电记账
          </h1>
        </Link>

        <div className="flex items-center gap-2">
          {!loading && user ? (
            <span className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 lg:inline-flex">
              {user.organizationName
                ? `${user.organizationName} · ${user.roleLabel}`
                : user.roleLabel}
            </span>
          ) : null}

          {showNav && navItems.length > 0 ? (
            <button
              type="button"
              aria-label="打开菜单"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 lg:hidden"
            >
              <span className="text-lg">{menuOpen ? "✕" : "☰"}</span>
            </button>
          ) : null}

          {loading ? (
            <span className="text-xs text-zinc-400">...</span>
          ) : user ? (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="btn-secondary hidden px-3 py-2 lg:inline-flex"
            >
              退出
            </button>
          ) : (
            <Link href="/login" className="btn-primary px-3 py-2">
              登录
            </Link>
          )}
        </div>
      </div>

      {showNav && navItems.length > 0 ? (
        <nav
          className={`border-t border-zinc-100 bg-white ${
            menuOpen ? "block" : "hidden lg:block"
          }`}
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 sm:px-6 lg:flex-row lg:gap-2">
            {navItems.map((item) => {
              const active = isNavActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-emerald-600 text-white"
                      : "text-zinc-600 hover:bg-emerald-50 hover:text-emerald-800"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {user ? (
              <div className="mt-2 border-t border-zinc-100 pt-2 text-xs text-zinc-500 lg:hidden">
                <p>
                  {user.organizationName ? `${user.organizationName} · ` : ""}
                  {user.account}
                  {user.driverName ? ` · ${user.driverName}` : ""}
                </p>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="btn-secondary mt-2 w-full"
                >
                  退出登录
                </button>
              </div>
            ) : null}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
