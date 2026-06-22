import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { FinanceWorkspace } from "@/components/finance-workspace";

export default function ReviewPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <PageHeader
          title="财务审核"
          description="处理待审核记录，可直接修改后通过；已通过记录可在「全部记录」中更正。"
        />
        <FinanceWorkspace />
      </main>
    </>
  );
}
