"use client";

import { useCallback, useEffect, useState } from "react";
import type { ExportPeriod } from "@/lib/export-utils";
import { StatsRulesBanner } from "@/components/stats-rules-banner";

const exportOptions: Array<{ period: ExportPeriod; label: string }> = [
  { period: "day", label: "导出今日" },
  { period: "week", label: "导出本周" },
  { period: "month", label: "导出本月" },
];

type ReviewStatusFilter = "" | "APPROVED" | "PENDING" | "REJECTED";

type DriverOption = {
  id: string;
  name: string;
  phone: string;
};

type VehicleOption = {
  id: string;
  plateNumber: string;
  model: string;
};

type CustomFilters = {
  startDate: string;
  endDate: string;
  driverIds: string[];
  vehicleIds: string[];
  plateNumber: string;
  reviewStatus: ReviewStatusFilter;
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function monthStartString() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .slice(0, 10);
}

const defaultCustomFilters: CustomFilters = {
  startDate: monthStartString(),
  endDate: todayString(),
  driverIds: [],
  vehicleIds: [],
  plateNumber: "",
  reviewStatus: "APPROVED",
};

async function downloadExcelResponse(response: Response, fallbackName: string) {
  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const matched = disposition.match(/filename="([^"]+)"/);
  const fileName = matched?.[1]
    ? decodeURIComponent(matched[1])
    : fallbackName;

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.URL.revokeObjectURL(url);

  return Number(response.headers.get("X-Export-Count") ?? "0");
}

export function ExportPanel() {
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
  const [customFilters, setCustomFilters] =
    useState<CustomFilters>(defaultCustomFilters);

  const loadOptions = useCallback(async () => {
    const [driversRes, vehiclesRes] = await Promise.all([
      fetch("/api/drivers"),
      fetch("/api/vehicles"),
    ]);
    const driversResult = (await driversRes.json()) as ApiResponse<
      DriverOption[]
    >;
    const vehiclesResult = (await vehiclesRes.json()) as ApiResponse<
      VehicleOption[]
    >;

    if (driversResult.ok && driversResult.data) {
      setDrivers(driversResult.data);
    }
    if (vehiclesResult.ok && vehiclesResult.data) {
      setVehicles(vehiclesResult.data);
    }
  }, []);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  async function handleQuickExport(period: ExportPeriod) {
    setExportingKey(period);
    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/export?period=${period}`);
      if (!response.ok) {
        const contentType = response.headers.get("content-type") ?? "";
        if (contentType.includes("application/json")) {
          const result = (await response.json()) as { error?: string };
          throw new Error(result.error ?? "导出失败");
        }
        throw new Error(`导出失败 (${response.status})`);
      }

      const count = await downloadExcelResponse(
        response,
        `charge-records-${period}.xlsx`,
      );
      setMessage(
        `${exportOptions.find((item) => item.period === period)?.label} 已开始下载，共 ${count} 条（仅审核通过）`,
      );
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "导出失败");
    } finally {
      setExportingKey(null);
    }
  }

  async function handleCustomExport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setExportingKey("custom");
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: customFilters.startDate,
          endDate: customFilters.endDate,
          driverIds: customFilters.driverIds,
          vehicleIds: customFilters.vehicleIds,
          plateNumber: customFilters.plateNumber.trim() || undefined,
          reviewStatus: customFilters.reviewStatus,
        }),
      });

      if (!response.ok) {
        const contentType = response.headers.get("content-type") ?? "";
        if (contentType.includes("application/json")) {
          const result = (await response.json()) as { error?: string };
          throw new Error(result.error ?? "导出失败");
        }
        throw new Error(`导出失败 (${response.status})`);
      }

      const count = await downloadExcelResponse(
        response,
        "charge-records-custom.xlsx",
      );
      setMessage(`自定义导出已开始下载，共 ${count} 条记录`);
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "导出失败");
    } finally {
      setExportingKey(null);
    }
  }

  function toggleMultiSelect(
    field: "driverIds" | "vehicleIds",
    value: string,
    checked: boolean,
  ) {
    setCustomFilters((current) => {
      const list = current[field];
      return {
        ...current,
        [field]: checked
          ? [...list, value]
          : list.filter((item) => item !== value),
      };
    });
  }

  return (
    <section className="card card-body space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-zinc-900">Excel 导出</h3>
        <div className="mt-4">
          <StatsRulesBanner variant="export" />
        </div>
        <p className="mt-4 text-sm text-zinc-600">
          快捷导出默认仅含「审核通过」；下方自定义导出可按日期、司机、车辆等条件筛选。
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          {exportOptions.map((option) => (
            <button
              key={option.period}
              type="button"
              disabled={exportingKey !== null}
              onClick={() => void handleQuickExport(option.period)}
              className="btn-secondary disabled:opacity-60"
            >
              {exportingKey === option.period ? "导出中..." : option.label}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleCustomExport}
        className="space-y-4 border-t border-zinc-100 pt-6"
      >
        <div>
          <h4 className="text-base font-semibold text-zinc-900">自定义导出</h4>
          <p className="mt-1 text-sm text-zinc-500">
            不选司机/车辆表示全部；审核状态默认「仅已通过」。
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">开始日期</span>
            <input
              type="date"
              required
              className="form-input"
              value={customFilters.startDate}
              onChange={(event) =>
                setCustomFilters((current) => ({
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
              required
              className="form-input"
              value={customFilters.endDate}
              onChange={(event) =>
                setCustomFilters((current) => ({
                  ...current,
                  endDate: event.target.value,
                }))
              }
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">审核状态</span>
            <select
              className="form-select"
              value={customFilters.reviewStatus}
              onChange={(event) =>
                setCustomFilters((current) => ({
                  ...current,
                  reviewStatus: event.target.value as ReviewStatusFilter,
                }))
              }
            >
              <option value="APPROVED">仅审核通过</option>
              <option value="">全部状态</option>
              <option value="PENDING">仅待审核</option>
              <option value="REJECTED">仅已驳回</option>
            </select>
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">车牌号（模糊）</span>
            <input
              className="form-input"
              value={customFilters.plateNumber}
              onChange={(event) =>
                setCustomFilters((current) => ({
                  ...current,
                  plateNumber: event.target.value,
                }))
              }
              placeholder="可选，例如：京A"
            />
          </label>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          <fieldset className="rounded-xl border border-zinc-200 p-4">
            <legend className="px-1 text-sm font-medium text-zinc-700">
              选择司机（可多选，不选=全部）
            </legend>
            <div className="mt-3 max-h-40 space-y-2 overflow-y-auto text-sm">
              {drivers.length === 0 ? (
                <p className="text-zinc-500">暂无司机数据</p>
              ) : (
                drivers.map((driver) => (
                  <label
                    key={driver.id}
                    className="flex cursor-pointer items-center gap-2"
                  >
                    <input
                      type="checkbox"
                      checked={customFilters.driverIds.includes(driver.id)}
                      onChange={(event) =>
                        toggleMultiSelect(
                          "driverIds",
                          driver.id,
                          event.target.checked,
                        )
                      }
                      className="rounded border-zinc-300"
                    />
                    <span>
                      {driver.name} · {driver.phone}
                    </span>
                  </label>
                ))
              )}
            </div>
          </fieldset>

          <fieldset className="rounded-xl border border-zinc-200 p-4">
            <legend className="px-1 text-sm font-medium text-zinc-700">
              选择车辆（可多选，不选=全部）
            </legend>
            <div className="mt-3 max-h-40 space-y-2 overflow-y-auto text-sm">
              {vehicles.length === 0 ? (
                <p className="text-zinc-500">暂无车辆数据</p>
              ) : (
                vehicles.map((vehicle) => (
                  <label
                    key={vehicle.id}
                    className="flex cursor-pointer items-center gap-2"
                  >
                    <input
                      type="checkbox"
                      checked={customFilters.vehicleIds.includes(vehicle.id)}
                      onChange={(event) =>
                        toggleMultiSelect(
                          "vehicleIds",
                          vehicle.id,
                          event.target.checked,
                        )
                      }
                      className="rounded border-zinc-300"
                    />
                    <span>
                      {vehicle.plateNumber} · {vehicle.model}
                    </span>
                  </label>
                ))
              )}
            </div>
          </fieldset>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={exportingKey !== null}
            className="btn-primary disabled:opacity-60"
          >
            {exportingKey === "custom" ? "导出中..." : "按条件导出"}
          </button>
          <button
            type="button"
            disabled={exportingKey !== null}
            onClick={() => setCustomFilters(defaultCustomFilters)}
            className="btn-secondary disabled:opacity-60"
          >
            重置条件
          </button>
        </div>
      </form>

      {message ? (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </section>
  );
}
