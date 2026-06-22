import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { FinanceUserManager } from "@/components/finance-user-manager";

export default function FinanceUsersPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <PageHeader
          title="财务账号管理"
          description="为本公司创建财务登录账号，用于充电审核、费用报表和数据导出。"
        />
        <FinanceUserManager />
      </main>
    </>
  );
}
