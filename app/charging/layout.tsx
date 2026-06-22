import { DriverMobileShell } from "@/components/driver-mobile-shell";

export default function ChargingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DriverMobileShell>{children}</DriverMobileShell>;
}
