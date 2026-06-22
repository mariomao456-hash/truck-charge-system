"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type DriverVehicle = {
  id: string;
  vehicleId: string;
  plateNumber: string;
  model: string;
  fleet: string;
};

type VehicleOption = {
  id: string;
  plateNumber: string;
  model: string;
  fleet: string;
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

export function DriverVehicleManager() {
  const [vehicles, setVehicles] = useState<DriverVehicle[]>([]);
  const [options, setOptions] = useState<VehicleOption[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [linkedResponse, optionsResponse] = await Promise.all([
        fetch("/api/driver-vehicles"),
        fetch("/api/driver-vehicles/options"),
      ]);

      const linkedResult = (await linkedResponse.json()) as ApiResponse<
        DriverVehicle[]
      >;
      const optionsResult = (await optionsResponse.json()) as ApiResponse<{
        linkedIds: string[];
        vehicles: VehicleOption[];
      }>;

      if (!linkedResult.ok || !linkedResult.data) {
        throw new Error(linkedResult.error ?? "加载常用车辆失败");
      }

      setVehicles(linkedResult.data);
      setOptions(optionsResult.data?.vehicles ?? []);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "加载常用车辆失败",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const availableOptions = options.filter(
    (option) => !vehicles.some((item) => item.vehicleId === option.id),
  );

  async function handleAdd() {
    if (!selectedId) {
      setError("请先选择要添加的车辆");
      return;
    }

    setSubmitting(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/driver-vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId: selectedId }),
      });
      const result = (await response.json()) as ApiResponse<DriverVehicle>;
      if (!result.ok) {
        throw new Error(result.error ?? "添加失败");
      }

      setSelectedId("");
      setMessage("常用车辆已添加");
      await loadData();
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : "添加失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(vehicleId: string, plateNumber: string) {
    if (!window.confirm(`确定从常用列表移除「${plateNumber}」吗？`)) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `/api/driver-vehicles?vehicleId=${encodeURIComponent(vehicleId)}`,
        { method: "DELETE" },
      );
      const result = (await response.json()) as ApiResponse<{ vehicleId: string }>;
      if (!result.ok) {
        throw new Error(result.error ?? "移除失败");
      }

      setMessage("常用车辆已移除");
      await loadData();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "移除失败");
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-zinc-900">添加常用车辆</h3>
        <p className="mt-2 text-sm text-zinc-500">
          从车队已有车辆中选择您常开的车辆，充电上报时只能选这些车牌。
        </p>

        <div className="mt-6 space-y-4">
          <select
            className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            <option value="">选择车牌号</option>
            {availableOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.plateNumber} · {option.model}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={submitting || availableOptions.length === 0}
            onClick={() => void handleAdd()}
            className="w-full rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting ? "添加中..." : "添加到常用车辆"}
          </button>
        </div>

        {availableOptions.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">
            暂无可添加车辆，或您已添加全部可用车辆。
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-zinc-900">我的常用车辆</h3>
            <p className="mt-1 text-sm text-zinc-500">共 {vehicles.length} 辆</p>
          </div>
          <Link
            href="/charging/new"
            className="rounded-xl border border-emerald-300 px-3 py-2 text-sm text-emerald-700 transition hover:bg-emerald-50"
          >
            去充电上报
          </Link>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-zinc-500">加载中...</p>
        ) : vehicles.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500">
            还没有常用车辆，请先在左侧添加。
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {vehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-zinc-900">
                    {vehicle.plateNumber}
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">
                    {vehicle.model} · {vehicle.fleet}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleRemove(vehicle.vehicleId, vehicle.plateNumber)
                  }
                  className="rounded-lg px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50"
                >
                  移除
                </button>
              </div>
            ))}
          </div>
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
