import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { MyChargeRecords } from "@/components/my-charge-records";

export default function MyChargeRecordsPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main-narrow">
        <PageHeader
          title="我的记录"
          description="查看本人提交的充电记录。待审核和已驳回记录支持编辑，待审核记录可删除。"
        />
        <MyChargeRecords />
      </main>
    </>
  );
}
