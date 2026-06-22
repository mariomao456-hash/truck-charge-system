import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { VehicleManager } from "@/components/vehicle-manager";

export default function TrucksPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <PageHeader
          title="车辆管理"
          description="维护重卡车辆档案，包括车牌号、车型、所属车队和当前状态。司机充电上报时会从这里选择车牌。"
        />
        <VehicleManager />
      </main>
    </>
  );
}
