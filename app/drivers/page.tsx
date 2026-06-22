import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { DriverManager } from "@/components/driver-manager";

export default function DriversPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <PageHeader
          title="司机管理"
          description="维护司机基本信息，包括姓名、手机号和所属车队。新增司机时可分配常用车辆并创建登录账号。"
        />
        <DriverManager />
      </main>
    </>
  );
}
