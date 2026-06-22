"use client";

import { useCallback, useEffect, useState } from "react";

type Driver = {
  id: string;
  name: string;
  phone: string;
  fleet: string;
  status: "ACTIVE" | "INACTIVE";
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

export function DriverSessionBar() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [currentDriver, setCurrentDriver] = useState<Driver | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadSession = useCallback(async () => {
    const response = await fetch("/api/session/driver");
    const result = (await response.json()) as ApiResponse<{ driver: Driver | null }>;
    if (result.ok && result.data?.driver) {
      setCurrentDriver(result.data.driver);
      setSelectedId(result.data.driver.id);
    }
  }, []);

  const loadDrivers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/drivers");
      const result = (await response.json()) as ApiResponse<Driver[]>;
      if (result.ok && result.data) {
        setDrivers(result.data.filter((driver) => driver.status === "ACTIVE"));
      }
      await loadSession();
    } finally {
      setLoading(false);
    }
  }, [loadSession]);

  useEffect(() => {
    void loadDrivers();
  }, [loadDrivers]);

  async function handleSave() {
    if (!selectedId) {
      setMessage("请先选择司机");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/session/driver", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driverId: selectedId }),
      });
      const result = (await response.json()) as ApiResponse<{ driver: Driver }>;
      if (!result.ok || !result.data?.driver) {
        throw new Error(result.error ?? "切换司机失败");
      }
      setCurrentDriver(result.data.driver);
      setMessage(`当前司机：${result.data.driver.name}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "切换司机失败");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-500">
        正在加载司机信息...
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-900">当前操作司机</p>
          <p className="mt-1 text-sm text-emerald-800">
            {currentDriver
              ? `${currentDriver.name}（${currentDriver.phone}）· ${currentDriver.fleet}`
              : "尚未选择，请先选择后再提交充电记录"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm outline-none"
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            <option value="">选择司机</option>
            {drivers.map((driver) => (
              <option key={driver.id} value={driver.id}>
                {driver.name} · {driver.fleet}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? "保存中..." : "确认切换"}
          </button>
        </div>
      </div>
      {message ? <p className="mt-3 text-sm text-emerald-800">{message}</p> : null}
    </div>
  );
}
