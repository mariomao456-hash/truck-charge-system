"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { paymentMethodLabels, reviewStatusLabels } from "@/lib/labels";
import { ReceiptImageGallery } from "@/components/receipt-image-gallery";
import { StatusBadge } from "@/components/status-badge";

type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED" | "";

type DriverOption = {
  id: string;
  name: string;
  phone: string;
};

type ChargeRecord = {
  id: string;
  chargeDate: string;
  stationName: string;
  kwh: number;
  amount: number;
  paymentMethod: keyof typeof paymentMethodLabels;
  receiptImages: string[];
  note: string | null;
  reviewStatus: Exclude<ReviewStatus, "">;
  rejectReason: string | null;
  correctionNote: string | null;
  reviewedAt: string | null;
  isPriceAlert: boolean;
  isDuplicateAlert: boolean;
  vehicle: {
    plateNumber: string;
    model: string;
  };
  driver: {
    name: string;
    phone: string;
  };
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

type Filters = {
  reviewStatus: ReviewStatus;
  startDate: string;
  endDate: string;
  plateNumber: string;
  driverId: string;
};

const emptyFilters: Filters = {
  reviewStatus: "",
  startDate: "",
  endDate: "",
  plateNumber: "",
  driverId: "",
};

function getReviewTone(status: ChargeRecord["reviewStatus"]) {
  if (status === "APPROVED") return "green";
  if (status === "REJECTED") return "red";
  return "amber";
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("zh-CN");
}

function formatDateTime(value: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString("zh-CN", { hour12: false });
}

export function FinanceRecordsList() {
  const [records, setRecords] = useState<ChargeRecord[]>([]);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(emptyFilters);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDrivers = useCallback(async () => {
    const response = await fetch("/api/drivers");
    const result = (await response.json()) as ApiResponse<DriverOption[]>;
    if (result.ok && result.data) {
      setDrivers(result.data);
    }
  }, []);

  const loadRecords = useCallback(async (activeFilters: Filters) => {
    setLoading(true);
    setError("");

    const params = new URLSearchParams({ scope: "finance" });
    if (activeFilters.reviewStatus) {
      params.set("reviewStatus", activeFilters.reviewStatus);
    }
    if (activeFilters.startDate) {
      params.set("startDate", activeFilters.startDate);
    }
    if (activeFilters.endDate) {
      params.set("endDate", activeFilters.endDate);
    }
    if (activeFilters.plateNumber.trim()) {
      params.set("plateNumber", activeFilters.plateNumber.trim());
    }
    if (activeFilters.driverId) {
      params.set("driverId", activeFilters.driverId);
    }

    try {
      const response = await fetch(`/api/charge-records?${params.toString()}`);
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
    void loadDrivers();
  }, [loadDrivers]);

  useEffect(() => {
    void loadRecords(appliedFilters);
  }, [appliedFilters, loadRecords]);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedFilters(filters);
    setExpandedId(null);
  }

  function handleReset() {
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setExpandedId(null);
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">审核状态</span>
            <select
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 outline-none focus:border-emerald-500"
              value={filters.reviewStatus}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  reviewStatus: event.target.value as ReviewStatus,
                }))
              }
            >
              <option value="">全部</option>
              <option value="PENDING">待审核</option>
              <option value="APPROVED">审核通过</option>
              <option value="REJECTED">审核驳回</option>
            </select>
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">司机</span>
            <select
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 outline-none focus:border-emerald-500"
              value={filters.driverId}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  driverId: event.target.value,
                }))
              }
            >
              <option value="">全部司机</option>
              {drivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {driver.name} · {driver.phone}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">车牌号</span>
            <input
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 outline-none focus:border-emerald-500"
              value={filters.plateNumber}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  plateNumber: event.target.value,
                }))
              }
              placeholder="支持模糊搜索"
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">开始日期</span>
            <input
              type="date"
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 outline-none focus:border-emerald-500"
              value={filters.startDate}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  startDate: event.target.value,
                }))
              }
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">结束日期</span>
            <input
              type="date"
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 outline-none focus:border-emerald-500"
              value={filters.endDate}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  endDate: event.target.value,
                }))
              }
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
          >
            查询
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-zinc-300 px-4 py-2 text-sm text-zinc-700 transition hover:bg-zinc-50"
          >
            重置
          </button>
        </div>
      </form>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-zinc-900">充电记录</h3>
            <p className="mt-1 text-sm text-zinc-500">
              共 {records.length} 条 · 含全部审核状态，与费用报表（仅已通过）口径不同
            </p>
          </div>
        </div>

        {loading ? (
          <p className="mt-8 text-sm text-zinc-500">加载中...</p>
        ) : error ? (
          <p className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : records.length === 0 ? (
          <p className="mt-8 rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500">
            没有符合条件的记录，请调整筛选条件后重试。
          </p>
        ) : (
          <div className="mt-6 space-y-4">
            {records.map((record) => {
              const expanded = expandedId === record.id;

              return (
                <article
                  key={record.id}
                  className="rounded-2xl border border-zinc-200 p-4"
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
                      </div>
                      <p className="mt-2 text-sm text-zinc-600">
                        {formatDate(record.chargeDate)} · {record.stationName}
                      </p>
                      <p className="mt-1 text-sm text-zinc-600">
                        {record.driver.name} · {record.kwh} kWh · ¥
                        {record.amount.toFixed(2)}
                      </p>
                    </div>

                    <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-start">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(expanded ? null : record.id)
                        }
                        className="rounded-lg px-3 py-1.5 text-sm text-zinc-700 transition hover:bg-zinc-50"
                      >
                        {expanded ? "收起详情" : "查看详情"}
                      </button>
                      {record.reviewStatus === "APPROVED" ? (
                        <Link
                          href={`/review/${record.id}/edit`}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-center text-sm font-medium text-white transition hover:bg-emerald-700"
                        >
                          更正
                        </Link>
                      ) : null}
                    </div>
                  </div>

                  {expanded ? (
                    <div className="mt-4 border-t border-zinc-100 pt-4 text-sm text-zinc-700">
                      <p>司机手机：{record.driver.phone}</p>
                      <p className="mt-1">车型：{record.vehicle.model}</p>
                      <p className="mt-1">
                        支付方式：{paymentMethodLabels[record.paymentMethod]}
                      </p>
                      <p className="mt-1">
                        审核时间：{formatDateTime(record.reviewedAt)}
                      </p>
                      {record.note ? (
                        <p className="mt-1">备注：{record.note}</p>
                      ) : null}
                      {record.rejectReason ? (
                        <p className="mt-1 text-red-600">
                          驳回原因：{record.rejectReason}
                        </p>
                      ) : null}
                      {record.correctionNote ? (
                        <p className="mt-1 text-blue-700">
                          更正说明：{record.correctionNote}
                        </p>
                      ) : null}
                      {record.reviewStatus === "PENDING" ? (
                        <Link
                          href="/review"
                          className="mt-3 inline-flex text-emerald-700"
                        >
                          前往待审核页处理 →
                        </Link>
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
