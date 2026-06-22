"use client";

import { useCallback, useEffect, useState } from "react";
import { vehicleStatusLabels } from "@/lib/labels";
import { StatusBadge } from "@/components/status-badge";

type VehicleStatus = "ACTIVE" | "INACTIVE";

type Vehicle = {
  id: string;
  plateNumber: string;
  model: string;
  fleet: string;
  status: VehicleStatus;
  createdAt: string;
};

type VehicleForm = {
  plateNumber: string;
  model: string;
  fleet: string;
  status: VehicleStatus;
};

const emptyForm: VehicleForm = {
  plateNumber: "",
  model: "",
  fleet: "",
  status: "ACTIVE",
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

function getStatusTone(status: VehicleStatus) {
  return status === "ACTIVE" ? "green" : "gray";
}

export function VehicleManager() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [form, setForm] = useState<VehicleForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/vehicles");
      const result = (await response.json()) as ApiResponse<Vehicle[]>;
      if (!result.ok || !result.data) {
        throw new Error(result.error ?? "加载车辆列表失败");
      }
      setVehicles(result.data);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "加载车辆列表失败",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVehicles();
  }, [loadVehicles]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setMessage("");
    setError("");
  }

  function startEdit(vehicle: Vehicle) {
    setEditingId(vehicle.id);
    setForm({
      plateNumber: vehicle.plateNumber,
      model: vehicle.model,
      fleet: vehicle.fleet,
      status: vehicle.status,
    });
    setMessage("");
    setError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setError("");

    const url = editingId ? `/api/vehicles/${editingId}` : "/api/vehicles";
    const method = editingId ? "PUT" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = (await response.json()) as ApiResponse<Vehicle>;
      if (!result.ok) {
        throw new Error(result.error ?? "保存失败");
      }

      setMessage(editingId ? "车辆信息已更新" : "车辆已新增");
      resetForm();
      await loadVehicles();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "保存失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string, plateNumber: string) {
    if (!window.confirm(`确定删除车辆「${plateNumber}」吗？`)) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
      const result = (await response.json()) as ApiResponse<{ id: string }>;
      if (!result.ok) {
        throw new Error(result.error ?? "删除失败");
      }
      setMessage("车辆已删除");
      if (editingId === id) {
        resetForm();
      }
      await loadVehicles();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : "删除失败",
      );
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-zinc-900">
          {editingId ? "编辑车辆" : "新增车辆"}
        </h3>
        <p className="mt-2 text-sm text-zinc-500">
          维护车牌号、车型和所属车队，供司机充电上报时选择。
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">车牌号</span>
            <input
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 outline-none focus:border-emerald-500"
              value={form.plateNumber}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  plateNumber: event.target.value,
                }))
              }
              placeholder="例如：粤B12345"
              required
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">车型</span>
            <input
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 outline-none focus:border-emerald-500"
              value={form.model}
              onChange={(event) =>
                setForm((current) => ({ ...current, model: event.target.value }))
              }
              placeholder="例如：解放J7纯电重卡"
              required
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">所属车队</span>
            <input
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 outline-none focus:border-emerald-500"
              value={form.fleet}
              onChange={(event) =>
                setForm((current) => ({ ...current, fleet: event.target.value }))
              }
              placeholder="例如：华南一队"
              required
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">状态</span>
            <select
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 outline-none focus:border-emerald-500"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as VehicleStatus,
                }))
              }
            >
              <option value="ACTIVE">在用</option>
              <option value="INACTIVE">停用</option>
            </select>
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? "保存中..." : editingId ? "保存修改" : "新增车辆"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
              >
                取消编辑
              </button>
            ) : null}
          </div>
        </form>

        {message ? (
          <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {message}
          </p>
        ) : null}
        {error ? (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-zinc-900">车辆列表</h3>
            <p className="mt-1 text-sm text-zinc-500">共 {vehicles.length} 辆</p>
          </div>
          <button
            type="button"
            onClick={() => void loadVehicles()}
            className="rounded-xl border border-zinc-300 px-3 py-2 text-sm text-zinc-700 transition hover:bg-zinc-50"
          >
            刷新
          </button>
        </div>

        {loading ? (
          <p className="mt-8 text-sm text-zinc-500">加载中...</p>
        ) : vehicles.length === 0 ? (
          <p className="mt-8 rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500">
            还没有车辆，请先在左侧新增。
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-zinc-200 text-zinc-500">
                <tr>
                  <th className="px-3 py-3 font-medium">车牌号</th>
                  <th className="px-3 py-3 font-medium">车型</th>
                  <th className="px-3 py-3 font-medium">所属车队</th>
                  <th className="px-3 py-3 font-medium">状态</th>
                  <th className="px-3 py-3 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle) => (
                  <tr key={vehicle.id} className="border-b border-zinc-100">
                    <td className="px-3 py-3 font-medium text-zinc-900">
                      {vehicle.plateNumber}
                    </td>
                    <td className="px-3 py-3 text-zinc-700">{vehicle.model}</td>
                    <td className="px-3 py-3 text-zinc-700">{vehicle.fleet}</td>
                    <td className="px-3 py-3">
                      <StatusBadge
                        label={vehicleStatusLabels[vehicle.status]}
                        tone={getStatusTone(vehicle.status)}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(vehicle)}
                          className="rounded-lg px-2 py-1 text-emerald-700 transition hover:bg-emerald-50"
                        >
                          编辑
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(vehicle.id, vehicle.plateNumber)
                          }
                          className="rounded-lg px-2 py-1 text-red-600 transition hover:bg-red-50"
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
