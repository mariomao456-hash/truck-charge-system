"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/charging/new", label: "上报" },
  { href: "/charging/mine", label: "记录" },
  { href: "/charging/vehicles", label: "车辆" },
];

function isTabActive(pathname: string, href: string) {
  if (href === "/charging/mine") {
    return (
      pathname.startsWith("/charging/mine") ||
      /\/charging\/[^/]+\/edit$/.test(pathname)
    );
  }
  return pathname.startsWith(href);
}

export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-lg">
        {tabs.map((tab) => {
          const active = isTabActive(pathname, tab.href);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-1 flex-col items-center py-3 text-xs font-medium transition ${
                active
                  ? "text-emerald-700"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              <span
                className={`mb-1 h-1 w-8 rounded-full ${
                  active ? "bg-emerald-600" : "bg-transparent"
                }`}
              />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
