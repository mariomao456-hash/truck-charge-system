import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { FinanceRecordEditPanel } from "@/components/finance-record-edit-panel";
import { parseReceiptImages } from "@/lib/charge-record-utils";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { PaymentMethod } from "@/generated/prisma/client";

type FinanceEditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function FinanceEditPage({ params }: FinanceEditPageProps) {
  const user = await getSessionUser();
  if (!user || !["FINANCE", "ADMIN"].includes(user.role) || !user.organizationId) {
    redirect("/");
  }

  const { id } = await params;
  const record = await prisma.chargeRecord.findFirst({
    where: { id, organizationId: user.organizationId },
    include: { vehicle: true, driver: true },
  });

  if (!record) {
    notFound();
  }

  if (record.reviewStatus === "REJECTED") {
    return (
      <>
        <SiteHeader />
        <main className="page-main-narrow">
          <div className="card card-body text-sm text-amber-900 border-amber-200 bg-amber-50">
            该记录已驳回，请等待司机重新提交后再处理。
            <Link href="/review" className="ml-2 font-medium text-emerald-700">
              返回财务审核
            </Link>
          </div>
        </main>
      </>
    );
  }

  if (record.reviewStatus === "PENDING") {
    redirect("/review");
  }

  return (
    <>
      <SiteHeader />
      <main className="page-main-narrow">
        <PageHeader
          title="更正充电记录"
          description={`${record.vehicle.plateNumber} · ${record.driver.name} · 已通过记录可由财务直接修改`}
        />
        {record.correctionNote ? (
          <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            上次更正说明：{record.correctionNote}
          </div>
        ) : null}
        <FinanceRecordEditPanel
          recordId={record.id}
          initialValues={{
            chargeDate: record.chargeDate.toISOString().slice(0, 10),
            vehicleId: record.vehicleId,
            driverId: record.driverId,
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
