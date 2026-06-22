import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { DriverAssignedVehicles } from "@/components/driver-assigned-vehicles";

export default function DriverVehiclesPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main-narrow">
        <PageHeader
          title="我的常用车辆"
          description="以下车辆由管理员在司机管理中分配。充电上报时只能从这些车牌中选择。"
        />
        <DriverAssignedVehicles />
      </main>
    </>
  );
}
