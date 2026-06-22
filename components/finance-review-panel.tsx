"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { paymentMethodLabels, reviewStatusLabels } from "@/lib/labels";
import { FinanceChargeRecordForm } from "@/components/finance-charge-record-form";
import { ReceiptImageGallery } from "@/components/receipt-image-gallery";
import { StatusBadge } from "@/components/status-badge";

type ChargeRecord = {
  id: string;
  chargeDate: string;
  vehicleId: string;
  driverId: string;
  stationName: string;
  kwh: number;
  amount: number;
  paymentMethod: keyof typeof paymentMethodLabels;
  receiptImages: string[];
  note: string | null;
  reviewStatus: "PENDING" | "APPROVED" | "REJECTED";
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

type BatchReviewResult = {
  succeeded: number;
  failed: number;
  results: Array<{ ok: boolean; id: string; error?: string }>;
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("zh-CN");
}

export function FinanceReviewPanel() {
  const [records, setRecords] = useState<ChargeRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [rejectReason, setRejectReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const selectedRecord = records.find((record) => record.id === selectedId) ?? null;
  const formInitialValues = useMemo(() => {
    if (!selectedRecord) {
      return null;
    }
    return {
      chargeDate: selectedRecord.chargeDate.slice(0, 10),
      vehicleId: selectedRecord.vehicleId,
      driverId: selectedRecord.driverId,
      stationName: selectedRecord.stationName,
      kwh: String(selectedRecord.kwh),
      amount: String(selectedRecord.amount),
      paymentMethod: selectedRecord.paymentMethod,
      receiptImages: selectedRecord.receiptImages,
      note: selectedRecord.note ?? "",
    };
  }, [selectedRecord]);
  const allChecked =
    records.length > 0 && checkedIds.length === records.length;

  const checkedCount = checkedIds.length;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/charge-records?reviewStatus=PENDING");
      const result = (await response.json()) as ApiResponse<ChargeRecord[]>;
      if (!result.ok || !result.data) {
        throw new Error(result.error ?? "加载待审核记录失败");
      }

      const data = result.data;
      setRecords(data);
      setCheckedIds((current) =>
        current.filter((id) => data.some((record) => record.id === id)),
      );
      setSelectedId((current) => {
        if (data.length === 0) {
          return null;
        }
        if (current && data.some((record) => record.id === current)) {
          return current;
        }
        return data[0]?.id ?? null;
      });
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "加载待审核记录失败",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  function toggleChecked(id: string) {
    setCheckedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function toggleSelectAll() {
    if (allChecked) {
      setCheckedIds([]);
      return;
    }
    setCheckedIds(records.map((record) => record.id));
  }

  async function handleReview(action: "approve" | "reject") {
    if (!selectedRecord) {
      return;
    }

    if (action === "reject" && !rejectReason.trim()) {
      setError("驳回时必须填写原因");
      return;
    }

    setSubmitting(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `/api/charge-records/review/${selectedRecord.id}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            rejectReason: action === "reject" ? rejectReason.trim() : undefined,
          }),
        },
      );
      const result = (await response.json()) as ApiResponse<ChargeRecord>;
      if (!result.ok) {
        throw new Error(result.error ?? "审核失败");
      }

      setMessage(
        action === "approve"
          ? `已通过 ${selectedRecord.vehicle.plateNumber} 的充电记录`
          : `已驳回 ${selectedRecord.vehicle.plateNumber} 的充电记录`,
      );
      setRejectReason("");
      await loadRecords();
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : "审核失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBatchReview(action: "approve" | "reject") {
    if (checkedIds.length === 0) {
      setError("请先勾选要批量处理的记录");
      return;
    }

    if (action === "reject" && !rejectReason.trim()) {
      setError("批量驳回时必须填写原因");
      return;
    }

    const actionLabel = action === "approve" ? "通过" : "驳回";
    if (
      !window.confirm(
        `确定批量${actionLabel}已选 ${checkedIds.length} 条记录吗？`,
      )
    ) {
      return;
    }

    setSubmitting(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/charge-records/batch-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: checkedIds,
          action,
          rejectReason: action === "reject" ? rejectReason.trim() : undefined,
        }),
      });
      const result = (await response.json()) as ApiResponse<BatchReviewResult>;
      if (!result.ok || !result.data) {
        throw new Error(result.error ?? "批量审核失败");
      }

      const { succeeded, failed } = result.data;
      setMessage(
        failed > 0
          ? `批量${actionLabel}完成：成功 ${succeeded} 条，失败 ${failed} 条`
          : `已批量${actionLabel} ${succeeded} 条记录`,
      );
      if (action === "approve") {
        setRejectReason("");
      }
      setCheckedIds([]);
      await loadRecords();
    } catch (batchError) {
      setError(
        batchError instanceof Error ? batchError.message : "批量审核失败",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const batchToolbar =
    records.length === 0 ? null : (
      <div className="mt-4 space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              checked={allChecked}
              onChange={toggleSelectAll}
              className="rounded border-zinc-300"
            />
            全选
          </label>
          <span className="text-xs text-zinc-500">已选 {checkedCount} 条</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={submitting || checkedCount === 0}
            onClick={() => void handleBatchReview("approve")}
            className="btn-primary px-3 py-1.5 text-xs disabled:opacity-60"
          >
            批量通过
          </button>
          <button
            type="button"
            disabled={submitting || checkedCount === 0}
            onClick={() => void handleBatchReview("reject")}
            className="btn-danger px-3 py-1.5 text-xs disabled:opacity-60"
          >
            批量驳回
          </button>
        </div>
        <p className="text-xs text-zinc-500">批量驳回需先在右侧填写驳回原因。</p>
      </div>
    );

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <section className="card card-body">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-zinc-900">待审核列表</h3>
            <p className="mt-1 text-sm text-zinc-500">共 {records.length} 条</p>
          </div>
          <button
            type="button"
            onClick={() => void loadRecords()}
            className="btn-secondary px-3 py-2 text-sm"
          >
            刷新
          </button>
        </div>

        {batchToolbar}

        {loading ? (
          <div className="mt-6 loading-pulse h-24" />
        ) : records.length === 0 ? (
          <div className="mt-6 empty-state">当前没有待审核记录</div>
        ) : (
          <div className="mt-4 space-y-2">
            {records.map((record) => {
              const active = selectedId === record.id;
              const checked = checkedIds.includes(record.id);

              return (
                <div
                  key={record.id}
                  className={`rounded-xl border transition ${
                    active
                      ? "border-emerald-300 bg-emerald-50"
                      : "border-zinc-200 bg-white hover:border-emerald-200"
                  }`}
                >
                  <div className="flex items-start gap-3 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleChecked(record.id)}
                      className="mt-1 rounded border-zinc-300"
                      aria-label={`选择 ${record.vehicle.plateNumber}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(record.id);
                        setError("");
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-zinc-900">
                          {record.vehicle.plateNumber}
                        </p>
                        <StatusBadge
                          label={reviewStatusLabels[record.reviewStatus]}
                          tone="amber"
                        />
                      </div>
                      <p className="mt-1 text-sm text-zinc-600">
                        {formatDate(record.chargeDate)} · {record.driver.name}
                      </p>
                      <p className="mt-1 text-sm text-zinc-600">
                        {record.kwh} kWh · ¥{record.amount.toFixed(2)}
                      </p>
                      {record.isPriceAlert || record.isDuplicateAlert ? (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {record.isPriceAlert ? (
                            <StatusBadge label="电价异常" tone="amber" />
                          ) : null}
                          {record.isDuplicateAlert ? (
                            <StatusBadge label="疑似重复" tone="red" />
                          ) : null}
                        </div>
                      ) : null}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card card-body">
        {!selectedRecord ? (
          <p className="text-sm text-zinc-500">请选择左侧记录查看详情</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-zinc-900">
                {selectedRecord.vehicle.plateNumber}
              </h3>
              {selectedRecord.isPriceAlert ? (
                <StatusBadge label="电价异常" tone="amber" />
              ) : null}
              {selectedRecord.isDuplicateAlert ? (
                <StatusBadge label="疑似重复" tone="red" />
              ) : null}
            </div>

            <div className="mt-6">
              <p className="mb-3 text-sm font-medium text-zinc-700">凭证预览</p>
              <p className="mb-3 text-xs text-zinc-500">
                点击图片可放大预览；下方表单也可更换凭证。
              </p>
              <ReceiptImageGallery images={selectedRecord.receiptImages} />
            </div>

            <div className="mt-6 border-t border-zinc-100 pt-6">
              <h4 className="mb-4 text-base font-semibold text-zinc-900">
                财务修改
              </h4>
              <p className="mb-4 text-sm text-zinc-500">
                发现小错误可直接改完再通过，无需驳回给司机。
              </p>
              {formInitialValues ? (
                <FinanceChargeRecordForm
                  key={selectedRecord.id}
                  recordId={selectedRecord.id}
                  reviewStatus="PENDING"
                  initialValues={formInitialValues}
                  compact
                  onSuccess={(successMessage) => {
                    setMessage(successMessage);
                    setError("");
                    void loadRecords();
                  }}
                  onError={setError}
                />
              ) : null}
            </div>

            <div className="mt-6 space-y-3 border-t border-zinc-100 pt-6">
              <p className="text-sm font-medium text-zinc-700">快速审核</p>
              <p className="text-xs text-zinc-500">
                信息无误时可一键通过；整单有问题再填写原因驳回。
              </p>
              <label className="block space-y-2 text-sm">
                <span className="font-medium text-zinc-700">驳回原因</span>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(event) => setRejectReason(event.target.value)}
                  placeholder="单条或批量驳回时必填，例如：凭证不清晰"
                  className="form-textarea"
                />
              </label>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleReview("approve")}
                  className="btn-secondary"
                >
                  直接通过
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleReview("reject")}
                  className="btn-danger"
                >
                  审核驳回
                </button>
              </div>
            </div>
          </>
        )}

        {message ? (
          <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {message}
          </p>
        ) : null}
        {error ? (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}
      </section>
    </div>
  );
}
