import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { ChargeRecordForm } from "@/components/charge-record-form";
import { parseReceiptImages } from "@/lib/charge-record-utils";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { PaymentMethod } from "@/generated/prisma/client";

type EditChargeRecordPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditChargeRecordPage({
  params,
}: EditChargeRecordPageProps) {
  const user = await getSessionUser();
  if (!user?.organizationId) {
    redirect("/");
  }

  const { id } = await params;
  const record = await prisma.chargeRecord.findFirst({
    where: { id, organizationId: user.organizationId },
    include: {
      vehicle: true,
    },
  });

  if (!record) {
    notFound();
  }

  if (record.reviewStatus === "APPROVED") {
    return (
      <>
        <SiteHeader />
        <main className="page-main-narrow">
          <div className="card card-body text-sm text-amber-900 border-amber-200 bg-amber-50">
            该记录已审核通过，无法修改。
            <Link href="/charging/mine" className="ml-2 font-medium text-emerald-700">
              返回我的记录
            </Link>
          </div>
        </main>
      </>
    );
  }

  const isResubmit = record.reviewStatus === "REJECTED";

  return (
    <>
      <SiteHeader />
      <main className="page-main-narrow">
        <PageHeader
          title={isResubmit ? "重新提交充电记录" : "编辑充电记录"}
          description={
            isResubmit
              ? "请根据驳回原因修改信息后重新提交，提交后将再次进入待审核状态。"
              : "仅待审核记录可以修改，保存后将重新进入审核流程。"
          }
        />
        {isResubmit && record.rejectReason ? (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            驳回原因：{record.rejectReason}
          </div>
        ) : null}
        <ChargeRecordForm
          recordId={record.id}
          isResubmit={isResubmit}
          initialValues={{
            chargeDate: record.chargeDate.toISOString().slice(0, 10),
            vehicleId: record.vehicleId,
            stationName: record.stationName,
            kwh: String(record.kwh),
            amount: String(record.amount),
            paymentMethod: record.paymentMethod as PaymentMethod,
            receiptImages: parseReceiptImages(record.receiptImages),
            note: record.note ?? "",
          }}
        />
      </main>
    </>
  );
}
