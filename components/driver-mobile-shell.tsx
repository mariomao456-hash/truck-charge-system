"use client";

import { usePathname } from "next/navigation";
import { MobileTabBar } from "@/components/mobile-tab-bar";

export function DriverMobileShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showTabBar =
    pathname.startsWith("/charging/new") ||
    pathname.startsWith("/charging/mine") ||
    pathname.startsWith("/charging/vehicles") ||
    /\/charging\/[^/]+\/edit$/.test(pathname);

  return (
    <>
      {children}
      {showTabBar ? <MobileTabBar /> : null}
      {showTabBar ? <div className="h-16 md:hidden" aria-hidden /> : null}
    </>
  );
}
