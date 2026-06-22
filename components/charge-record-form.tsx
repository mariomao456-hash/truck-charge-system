"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ImageUploader } from "@/components/image-uploader";
import { StationNameInput } from "@/components/station-name-input";
import { paymentMethodLabels } from "@/lib/labels";
import {
  loadStationHistory,
  mergeStationHistory,
  saveStationHistory,
} from "@/lib/station-history";

type PaymentMethod = keyof typeof paymentMethodLabels;

type Vehicle = {
  id: string;
  plateNumber: string;
  model: string;
  status: "ACTIVE" | "INACTIVE";
};

type ChargeRecordFormProps = {
  recordId?: string;
  isResubmit?: boolean;
  initialValues?: {
    chargeDate: string;
    vehicleId: string;
    stationName: string;
    kwh: string;
    amount: string;
    paymentMethod: PaymentMethod;
    receiptImages: string[];
    note: string;
  };
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

export function ChargeRecordForm({
  recordId,
  isResubmit = false,
  initialValues,
}: ChargeRecordFormProps) {
  const router = useRouter();
  const isEditing = Boolean(recordId);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [form, setForm] = useState({
    chargeDate: initialValues?.chargeDate ?? todayString(),
    vehicleId: initialValues?.vehicleId ?? "",
    stationName: initialValues?.stationName ?? "",
    kwh: initialValues?.kwh ?? "",
    amount: initialValues?.amount ?? "",
    paymentMethod: initialValues?.paymentMethod ?? ("WECHAT" as PaymentMethod),
    receiptImages: initialValues?.receiptImages ?? [],
    note: initialValues?.note ?? "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [stationHistory, setStationHistory] = useState<string[]>([]);
  const [historyUserKey, setHistoryUserKey] = useState("");

  const loadStationSuggestions = useCallback(async (userKey: string) => {
    const cached = loadStationHistory(userKey);

    try {
      const response = await fetch("/api/charge-records");
      const result = (await response.json()) as ApiResponse<
        Array<{ stationName: string }>
      >;

      const fromRecords =
        result.ok && result.data
          ? result.data.map((record) => record.stationName)
          : [];

      const merged = mergeStationHistory(cached, fromRecords);
      setStationHistory(merged);
    } catch {
      setStationHistory(cached);
    }
  }, []);

  const loadVehicles = useCallback(async () => {
    const sessionResponse = await fetch("/api/auth/session");
    const sessionResult = (await sessionResponse.json()) as ApiResponse<{
      user: { id: string; role: string } | null;
    }>;

    const user = sessionResult.data?.user;
    if (user?.id) {
      setHistoryUserKey(user.id);
      await loadStationSuggestions(user.id);
    }

    const endpoint =
      user?.role === "ADMIN" ? "/api/vehicles" : "/api/driver-vehicles";

    const response = await fetch(endpoint);
    const result = (await response.json()) as ApiResponse<
      Array<{
        id?: string;
        vehicleId?: string;
        plateNumber: string;
        model: string;
        status?: "ACTIVE" | "INACTIVE";
      }>
    >;

    if (result.ok && result.data) {
      setVehicles(
        result.data.map((item) => ({
          id: item.vehicleId ?? item.id ?? "",
          plateNumber: item.plateNumber,
          model: item.model,
          status: item.status ?? "ACTIVE",
        })),
      );
    }
  }, [loadStationSuggestions]);

  useEffect(() => {
    void loadVehicles();
  }, [loadVehicles]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setWarnings([]);

    const payload = {
      ...form,
      kwh: Number(form.kwh),
      amount: Number(form.amount),
    };

    const url = isEditing
      ? `/api/charge-records/${recordId}`
      : "/api/charge-records";
    const method = isEditing ? "PUT" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as ApiResponse<{
        warnings?: {
          priceAlert?: string | null;
          duplicateAlert?: string | null;
        };
      }>;

      if (!result.ok) {
        throw new Error(result.error ?? "提交失败");
      }

      const nextWarnings = [
        result.data?.warnings?.priceAlert,
        result.data?.warnings?.duplicateAlert,
      ].filter((item): item is string => Boolean(item));

      if (nextWarnings.length > 0) {
        setWarnings(nextWarnings);
      }

      if (historyUserKey && form.stationName.trim()) {
        setStationHistory(
          saveStationHistory(historyUserKey, form.stationName.trim()),
        );
      }

      router.push("/charging/mine");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "提交失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="card card-body">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">车牌号</span>
            <select
              required
              className="form-select"
              value={form.vehicleId}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  vehicleId: event.target.value,
                }))
              }
            >
              <option value="">请选择车牌号</option>
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.plateNumber} · {vehicle.model}
                </option>
              ))}
            </select>
            {vehicles.length === 0 ? (
              <p className="text-xs text-amber-700">
                管理员尚未分配常用车辆，请联系管理员在「司机管理」中维护。
              </p>
            ) : null}
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">充电日期</span>
            <input
              type="date"
              required
              className="form-input"
              value={form.chargeDate}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  chargeDate: event.target.value,
                }))
              }
            />
          </label>

          <label className="block space-y-2 text-sm md:col-span-2">
            <span className="font-medium text-zinc-700">充电站名称</span>
            <StationNameInput
              value={form.stationName}
              onChange={(stationName) =>
                setForm((current) => ({ ...current, stationName }))
              }
              history={stationHistory}
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">充电度数 (kWh)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              className="form-input"
              value={form.kwh}
              onChange={(event) =>
                setForm((current) => ({ ...current, kwh: event.target.value }))
              }
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">充电金额 (元)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              className="form-input"
              value={form.amount}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  amount: event.target.value,
                }))
              }
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">支付方式</span>
            <select
              required
              className="form-select"
              value={form.paymentMethod}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  paymentMethod: event.target.value as PaymentMethod,
                }))
              }
            >
              {Object.entries(paymentMethodLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-2 text-sm md:col-span-2">
            <span className="font-medium text-zinc-700">备注</span>
            <textarea
              rows={3}
              className="form-textarea"
              value={form.note}
              onChange={(event) =>
                setForm((current) => ({ ...current, note: event.target.value }))
              }
              placeholder="可选，例如：夜间谷电"
            />
          </label>

          <div className="md:col-span-2">
            <p className="mb-2 text-sm font-medium text-zinc-700">上传凭证</p>
            <ImageUploader
              value={form.receiptImages}
              onChange={(receiptImages) =>
                setForm((current) => ({ ...current, receiptImages }))
              }
            />
          </div>
        </div>

        {warnings.length > 0 ? (
          <div className="mt-4 space-y-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {warnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </div>
        ) : null}

        {error ? (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? "提交中..." : isEditing ? (isResubmit ? "重新提交" : "保存修改") : "提交充电记录"}
          </button>
          <Link href="/charging/mine" className="btn-secondary">
            返回我的记录
          </Link>
        </div>
      </form>
    </div>
  );
}
