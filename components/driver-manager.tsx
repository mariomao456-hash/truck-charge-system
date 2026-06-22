"use client";

import { useCallback, useEffect, useState } from "react";
import { driverStatusLabels } from "@/lib/labels";
import { StatusBadge } from "@/components/status-badge";

type DriverStatus = "ACTIVE" | "INACTIVE";

type Vehicle = {
  id: string;
  plateNumber: string;
  model: string;
  status: "ACTIVE" | "INACTIVE";
};

type Driver = {
  id: string;
  name: string;
  phone: string;
  fleet: string;
  status: DriverStatus;
  account: string;
  password: string;
  vehicleIds: string[];
  vehicles: Array<{
    id: string;
    plateNumber: string;
    model: string;
  }>;
};

type DriverForm = {
  name: string;
  phone: string;
  fleet: string;
  status: DriverStatus;
  password: string;
  vehicleIds: string[];
};

const emptyForm: DriverForm = {
  name: "",
  phone: "",
  fleet: "",
  status: "ACTIVE",
  password: "",
  vehicleIds: [],
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

function getStatusTone(status: DriverStatus) {
  return status === "ACTIVE" ? "green" : "gray";
}

function toggleVehicleId(current: string[], vehicleId: string) {
  return current.includes(vehicleId)
    ? current.filter((id) => id !== vehicleId)
    : [...current, vehicleId];
}

function formatRequestError(error: unknown) {
  if (error instanceof TypeError && error.message === "Failed to fetch") {
    return "无法连接服务器，请确认开发服务已启动，并访问 http://localhost:3000";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "操作失败，请稍后重试";
}

async function readApiResponse<T>(response: Response): Promise<T> {
  let result: ApiResponse<T>;

  try {
    result = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`服务器返回异常（${response.status}），请刷新页面后重试`);
  }

  if (!result.ok) {
    throw new Error(result.error ?? "操作失败");
  }

  if (result.data === undefined) {
    throw new Error("服务器未返回有效数据");
  }

  return result.data;
}

export function DriverManager() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [form, setForm] = useState<DriverForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadDrivers = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) {
      setLoading(true);
    }
    setError("");

    try {
      const response = await fetch("/api/drivers", { cache: "no-store" });
      const data = await readApiResponse<Driver[]>(response);
      setDrivers(data);
    } catch (loadError) {
      setError(formatRequestError(loadError));
    } finally {
      if (!options?.silent) {
        setLoading(false);
      }
    }
  }, []);

  const loadVehicles = useCallback(async () => {
    try {
      const response = await fetch("/api/vehicles", { cache: "no-store" });
      const data = await readApiResponse<Vehicle[]>(response);
      setVehicles(data.filter((vehicle) => vehicle.status === "ACTIVE"));
    } catch {
      setVehicles([]);
    }
  }, []);

  useEffect(() => {
    void Promise.all([loadDrivers(), loadVehicles()]);
  }, [loadDrivers, loadVehicles]);

  function resetFormFields() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function startEdit(driver: Driver) {
    setEditingId(driver.id);
    setForm({
      name: driver.name,
      phone: driver.phone,
      fleet: driver.fleet,
      status: driver.status,
      password: "",
      vehicleIds: driver.vehicleIds,
    });
    setMessage("");
    setError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setError("");

    const url = editingId ? `/api/drivers/${editingId}` : "/api/drivers";
    const method = editingId ? "PUT" : "POST";
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      fleet: form.fleet.trim(),
      status: form.status,
      vehicleIds: form.vehicleIds,
    };

    if (editingId) {
      if (form.password.trim()) {
        payload.password = form.password.trim();
      }
    } else {
      payload.password = form.password.trim();
    }

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
      });
      await readApiResponse<Driver>(response);

      setMessage(
        editingId
          ? "司机信息已更新"
          : `司机已新增，登录账号为手机号 ${form.phone.trim()}`,
      );
      resetFormFields();
      await loadDrivers({ silent: true });
    } catch (submitError) {
      setError(formatRequestError(submitError));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`确定删除司机「${name}」吗？`)) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/drivers/${id}`, {
        method: "DELETE",
        cache: "no-store",
      });
      await readApiResponse<{ id: string }>(response);
      setMessage("司机已删除");
      if (editingId === id) {
        resetFormFields();
      }
      await loadDrivers({ silent: true });
    } catch (deleteError) {
      setError(formatRequestError(deleteError));
    }
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[420px_1fr]">
      <section className="card card-body">
        <h3 className="text-lg font-semibold text-zinc-900">
          {editingId ? "编辑司机" : "新增司机"}
        </h3>
        <p className="mt-2 text-sm text-zinc-500">
          录入司机信息后会自动创建登录账号，账号为手机号，密码由管理员设置。
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">姓名</span>
            <input
              className="form-input"
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              required
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">手机号（登录账号）</span>
            <input
              className="form-input"
              value={form.phone}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  phone: event.target.value,
                }))
              }
              placeholder="11 位手机号"
              required
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">
              {editingId ? "重置密码（留空则不修改）" : "登录密码"}
            </span>
            <input
              type="password"
              className="form-input"
              value={form.password}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  password: event.target.value,
                }))
              }
              placeholder={editingId ? "不修改请留空" : "至少 6 位"}
              required={!editingId}
              minLength={editingId ? undefined : 6}
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">所属车队</span>
            <input
              className="form-input"
              value={form.fleet}
              onChange={(event) =>
                setForm((current) => ({ ...current, fleet: event.target.value }))
              }
              required
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">状态</span>
            <select
              className="form-select"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as DriverStatus,
                }))
              }
            >
              <option value="ACTIVE">在职</option>
              <option value="INACTIVE">离职</option>
            </select>
          </label>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-zinc-700">
              常用车辆
            </legend>
            <p className="text-xs text-zinc-500">
              勾选该司机常开的车辆，司机登录后只能上报这些车牌。
            </p>
            <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-zinc-200 p-3">
              {vehicles.length === 0 ? (
                <p className="text-sm text-zinc-500">请先在车辆管理中添加车辆</p>
              ) : (
                vehicles.map((vehicle) => (
                  <label
                    key={vehicle.id}
                    className="flex cursor-pointer items-start gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={form.vehicleIds.includes(vehicle.id)}
                      onChange={() =>
                        setForm((current) => ({
                          ...current,
                          vehicleIds: toggleVehicleId(
                            current.vehicleIds,
                            vehicle.id,
                          ),
                        }))
                      }
                      className="mt-1"
                    />
                    <span>
                      {vehicle.plateNumber}
                      <span className="block text-xs text-zinc-500">
                        {vehicle.model}
                      </span>
                    </span>
                  </label>
                ))
              )}
            </div>
          </fieldset>

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? "保存中..." : editingId ? "保存修改" : "新增司机"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={resetFormFields}
                className="btn-secondary"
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

      <section className="card card-body">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-zinc-900">司机列表</h3>
            <p className="mt-1 text-sm text-zinc-500">共 {drivers.length} 人</p>
          </div>
          <button
            type="button"
            onClick={() => void loadDrivers()}
            className="btn-secondary px-3 py-2"
          >
            刷新
          </button>
        </div>

        {loading ? (
          <div className="mt-8 loading-pulse h-24" />
        ) : drivers.length === 0 ? (
          <div className="mt-8 empty-state">还没有司机，请先在左侧新增。</div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-zinc-200 text-zinc-500">
                <tr>
                  <th className="px-3 py-3 font-medium">姓名</th>
                  <th className="px-3 py-3 font-medium">手机号/账号</th>
                  <th className="px-3 py-3 font-medium">登录密码</th>
                  <th className="px-3 py-3 font-medium">常用车辆</th>
                  <th className="px-3 py-3 font-medium">状态</th>
                  <th className="px-3 py-3 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((driver) => (
                  <tr key={driver.id} className="border-b border-zinc-100">
                    <td className="px-3 py-3 font-medium text-zinc-900">
                      {driver.name}
                    </td>
                    <td className="px-3 py-3 text-zinc-700">{driver.phone}</td>
                    <td className="px-3 py-3 font-mono text-zinc-700">
                      {driver.password}
                    </td>
                    <td className="px-3 py-3 text-zinc-700">
                      {driver.vehicles.length > 0
                        ? driver.vehicles
                            .map((vehicle) => vehicle.plateNumber)
                            .join("、")
                        : "未分配"}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge
                        label={driverStatusLabels[driver.status]}
                        tone={getStatusTone(driver.status)}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(driver)}
                          className="rounded-lg px-2 py-1 text-emerald-700 transition hover:bg-emerald-50"
                        >
                          编辑
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(driver.id, driver.name)}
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
