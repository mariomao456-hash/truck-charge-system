import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { ChargeRecordForm } from "@/components/charge-record-form";

export default function NewChargeRecordPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main-narrow">
        <PageHeader
          title="充电上报"
          description="填写本次充电信息并上传凭证，提交后将进入财务审核流程。"
        />
        <ChargeRecordForm />
      </main>
    </>
  );
}
