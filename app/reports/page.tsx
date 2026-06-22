import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { ExportPanel } from "@/components/export-panel";
import { StatsDashboard } from "@/components/stats-dashboard";

export default function ReportsPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <PageHeader
          title="费用报表"
          description="正式对账数据：仅统计审核通过的记录，与 Excel 导出规则一致。工作台数字可能更大（含待审核）。"
        />
        <div className="space-y-8">
          <ExportPanel />
          <StatsDashboard />
        </div>
      </main>
    </>
  );
}
