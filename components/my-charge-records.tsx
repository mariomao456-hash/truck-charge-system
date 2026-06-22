"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { paymentMethodLabels, reviewStatusLabels } from "@/lib/labels";
import { ReceiptImageGallery } from "@/components/receipt-image-gallery";
import { StatusBadge } from "@/components/status-badge";

type ReviewStatus = keyof typeof reviewStatusLabels;

type ChargeRecord = {
  id: string;
  chargeDate: string;
  stationName: string;
  kwh: number;
  amount: number;
  paymentMethod: keyof typeof paymentMethodLabels;
  receiptImages: string[];
  note: string | null;
  reviewStatus: ReviewStatus;
  rejectReason: string | null;
  isPriceAlert: boolean;
  isDuplicateAlert: boolean;
  vehicle: {
    plateNumber: string;
    model: string;
  };
  driver: {
    name: string;
  };
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

function getReviewTone(status: ReviewStatus) {
  if (status === "APPROVED") return "green";
  if (status === "REJECTED") return "red";
  return "amber";
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("zh-CN");
}

export function MyChargeRecords() {
  const [records, setRecords] = useState<ChargeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/charge-records");
      const result = (await response.json()) as ApiResponse<ChargeRecord[]>;
      if (!result.ok || !result.data) {
        throw new Error(result.error ?? "加载记录失败");
      }
      setRecords(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "加载记录失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  async function handleDelete(id: string) {
    if (!window.confirm("确定删除这条待审核记录吗？")) {
      return;
    }

    const response = await fetch(`/api/charge-records/${id}`, {
      method: "DELETE",
    });
    const result = (await response.json()) as ApiResponse<{ id: string }>;
    if (!result.ok) {
      setError(result.error ?? "删除失败");
      return;
    }

    await loadRecords();
  }

  return (
    <div className="space-y-6">
      <section className="card card-body">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-zinc-900">我的充电记录</h3>
            <p className="mt-1 text-sm text-zinc-500">共 {records.length} 条</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void loadRecords()}
              className="btn-secondary px-3 py-2"
            >
              刷新
            </button>
            <Link href="/charging/new" className="btn-primary px-4 py-2">
              新增上报
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 loading-pulse h-32" />
        ) : error ? (
          <p className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : records.length === 0 ? (
          <div className="mt-8 empty-state">
            还没有充电记录，先去
            <Link href="/charging/new" className="text-emerald-700">
              提交一条
            </Link>
            吧。
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {records.map((record) => {
              const expanded = expandedId === record.id;

              return (
                <article
                  key={record.id}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-4"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-base font-semibold text-zinc-900">
                          {record.vehicle.plateNumber}
                        </h4>
                        <StatusBadge
                          label={reviewStatusLabels[record.reviewStatus]}
                          tone={getReviewTone(record.reviewStatus)}
                        />
                        {record.isPriceAlert ? (
                          <StatusBadge label="电价异常" tone="amber" />
                        ) : null}
                        {record.isDuplicateAlert ? (
                          <StatusBadge label="疑似重复" tone="red" />
                        ) : null}
                      </div>
                      <p className="mt-2 text-sm text-zinc-600">
                        {formatDate(record.chargeDate)} · {record.stationName}
                      </p>
                      <p className="mt-1 text-sm text-zinc-600">
                        {record.kwh} kWh · ¥{record.amount.toFixed(2)} ·{" "}
                        {paymentMethodLabels[record.paymentMethod]}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(expanded ? null : record.id)
                        }
                        className="rounded-lg px-3 py-1.5 text-sm text-zinc-700 transition hover:bg-zinc-50"
                      >
                        {expanded ? "收起详情" : "查看详情"}
                      </button>
                      {record.reviewStatus === "PENDING" ? (
                        <>
                          <Link
                            href={`/charging/${record.id}/edit`}
                            className="rounded-lg px-3 py-1.5 text-sm text-emerald-700 transition hover:bg-emerald-50"
                          >
                            编辑
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleDelete(record.id)}
                            className="rounded-lg px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50"
                          >
                            删除
                          </button>
                        </>
                      ) : null}
                      {record.reviewStatus === "REJECTED" ? (
                        <Link
                          href={`/charging/${record.id}/edit`}
                          className="rounded-lg px-3 py-1.5 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50"
                        >
                          重新提交
                        </Link>
                      ) : null}
                    </div>
                  </div>

                  {expanded ? (
                    <div className="mt-4 border-t border-zinc-100 pt-4 text-sm text-zinc-700">
                      <p>司机：{record.driver.name}</p>
                      <p className="mt-1">车型：{record.vehicle.model}</p>
                      {record.note ? (
                        <p className="mt-1">备注：{record.note}</p>
                      ) : null}
                      {record.rejectReason ? (
                        <p className="mt-1 text-red-600">
                          驳回原因：{record.rejectReason}
                        </p>
                      ) : null}
                      {record.reviewStatus === "REJECTED" ? (
                        <p className="mt-2 text-sm text-zinc-500">
                          修改后可点击「重新提交」，记录将回到待审核状态。
                        </p>
                      ) : null}
                      <div className="mt-3">
                        <p className="mb-2 text-xs text-zinc-500">凭证图片（点击可放大）</p>
                        <ReceiptImageGallery
                          images={record.receiptImages}
                          thumbnailClassName="h-24 w-24"
                        />
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
