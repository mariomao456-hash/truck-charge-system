"use client";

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

type VehicleOption = {
  id: string;
  plateNumber: string;
  model: string;
};

type DriverOption = {
  id: string;
  name: string;
  phone: string;
};

export type FinanceFormValues = {
  chargeDate: string;
  vehicleId: string;
  driverId: string;
  stationName: string;
  kwh: string;
  amount: string;
  paymentMethod: PaymentMethod;
  receiptImages: string[];
  note: string;
};

type FinanceChargeRecordFormProps = {
  recordId: string;
  reviewStatus: "PENDING" | "APPROVED";
  initialValues: FinanceFormValues;
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
  compact?: boolean;
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

export function FinanceChargeRecordForm({
  recordId,
  reviewStatus,
  initialValues,
  onSuccess,
  onError,
  compact = false,
}: FinanceChargeRecordFormProps) {
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [form, setForm] = useState(initialValues);
  const [correctionNote, setCorrectionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [stationHistory, setStationHistory] = useState<string[]>([]);
  const [historyUserKey, setHistoryUserKey] = useState("");

  useEffect(() => {
    setForm(initialValues);
    setCorrectionNote("");
  }, [initialValues, recordId]);

  const loadStationSuggestions = useCallback(async (userKey: string) => {
    const cached = loadStationHistory(userKey);
    try {
      const response = await fetch("/api/charge-records?scope=finance");
      const result = (await response.json()) as ApiResponse<
        Array<{ stationName: string }>
      >;
      const fromRecords =
        result.ok && result.data
          ? result.data.map((record) => record.stationName)
          : [];
      setStationHistory(mergeStationHistory(cached, fromRecords));
    } catch {
      setStationHistory(cached);
    }
  }, []);

  const loadOptions = useCallback(async () => {
    const sessionResponse = await fetch("/api/auth/session");
    const sessionResult = (await sessionResponse.json()) as ApiResponse<{
      user: { id: string } | null;
    }>;
    const userId = sessionResult.data?.user?.id;
    if (userId) {
      setHistoryUserKey(userId);
      await loadStationSuggestions(userId);
    }

    const [vehiclesRes, driversRes] = await Promise.all([
      fetch("/api/vehicles"),
      fetch("/api/drivers"),
    ]);
    const vehiclesResult = (await vehiclesRes.json()) as ApiResponse<
      VehicleOption[]
    >;
    const driversResult = (await driversRes.json()) as ApiResponse<
      DriverOption[]
    >;

    if (vehiclesResult.ok && vehiclesResult.data) {
      setVehicles(vehiclesResult.data);
    }
    if (driversResult.ok && driversResult.data) {
      setDrivers(driversResult.data);
    }
  }, [loadStationSuggestions]);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  async function submitAction(
    action: "save" | "save_and_approve" | "revoke_approval",
  ) {
    if (
      reviewStatus === "APPROVED" &&
      action === "save" &&
      !correctionNote.trim()
    ) {
      onError?.("更正已通过记录时必须填写更正说明");
      return;
    }

    if (
      action === "revoke_approval" &&
      !window.confirm("确定撤销通过吗？记录将回到待审核状态。")
    ) {
      return;
    }

    setSubmitting(true);
    onError?.("");

    const payload =
      action === "revoke_approval"
        ? { action }
        : {
            ...form,
            kwh: Number(form.kwh),
            amount: Number(form.amount),
            action,
            correctionNote: correctionNote.trim() || undefined,
          };

    try {
      const response = await fetch(`/api/charge-records/finance/${recordId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          `接口异常 (${response.status})，请刷新页面或重启开发服务后重试`,
        );
      }
      const result = (await response.json()) as ApiResponse<unknown>;
      if (!result.ok) {
        throw new Error(result.error ?? "操作失败");
      }

      if (historyUserKey && form.stationName.trim()) {
        setStationHistory(
          saveStationHistory(historyUserKey, form.stationName.trim()),
        );
      }

      const messages: Record<typeof action, string> = {
        save:
          reviewStatus === "APPROVED"
            ? "已保存更正，记录仍为审核通过"
            : "已保存修改，记录仍为待审核",
        save_and_approve: "已保存修改并审核通过",
        revoke_approval: "已撤销通过，记录回到待审核",
      };
      onSuccess?.(messages[action]);
    } catch (submitError) {
      onError?.(
        submitError instanceof Error ? submitError.message : "操作失败",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={compact ? "space-y-4" : "space-y-6"}>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block space-y-2 text-sm">
          <span className="font-medium text-zinc-700">司机</span>
          <select
            required
            className="form-select"
            value={form.driverId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                driverId: event.target.value,
              }))
            }
          >
            <option value="">请选择司机</option>
            {drivers.map((driver) => (
              <option key={driver.id} value={driver.id}>
                {driver.name} · {driver.phone}
              </option>
            ))}
          </select>
        </label>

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

        <label className="block space-y-2 text-sm md:col-span-2">
          <span className="font-medium text-zinc-700">备注</span>
          <textarea
            rows={2}
            className="form-textarea"
            value={form.note}
            onChange={(event) =>
              setForm((current) => ({ ...current, note: event.target.value }))
            }
            placeholder="可选"
          />
        </label>

        {reviewStatus === "APPROVED" ? (
          <label className="block space-y-2 text-sm md:col-span-2">
            <span className="font-medium text-zinc-700">更正说明</span>
            <textarea
              rows={2}
              required
              className="form-textarea"
              value={correctionNote}
              onChange={(event) => setCorrectionNote(event.target.value)}
              placeholder="必填，例如：金额录入错误，已由财务更正"
            />
          </label>
        ) : null}

        <div className="md:col-span-2">
          <p className="mb-2 text-sm font-medium text-zinc-700">凭证图片</p>
          <ImageUploader
            value={form.receiptImages}
            onChange={(receiptImages) =>
              setForm((current) => ({ ...current, receiptImages }))
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3 border-t border-zinc-100 pt-4">
        {reviewStatus === "PENDING" ? (
          <>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitAction("save")}
              className="btn-secondary"
            >
              保存修改
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitAction("save_and_approve")}
              className="btn-primary"
            >
              保存并通过
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitAction("save")}
              className="btn-primary"
            >
              保存更正
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitAction("revoke_approval")}
              className="btn-secondary"
            >
              撤销通过
            </button>
          </>
        )}
      </div>
    </div>
  );
}
