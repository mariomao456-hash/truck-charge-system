"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type DriverVehicle = {
  vehicleId: string;
  plateNumber: string;
  model: string;
  fleet: string;
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

export function DriverAssignedVehicles() {
  const [vehicles, setVehicles] = useState<DriverVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/driver-vehicles");
      const result = (await response.json()) as ApiResponse<
        Array<{
          vehicleId: string;
          plateNumber: string;
          model: string;
          fleet: string;
        }>
      >;

      if (!result.ok || !result.data) {
        throw new Error(result.error ?? "加载常用车辆失败");
      }

      setVehicles(result.data);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "加载常用车辆失败",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVehicles();
  }, [loadVehicles]);

  if (loading) {
    return <div className="loading-pulse h-24" />;
  }

  if (error) {
    return (
      <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
      </p>
    );
  }

  if (vehicles.length === 0) {
    return (
      <div className="empty-state">
        管理员尚未为您分配常用车辆，请联系管理员在「司机管理」中维护。
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {vehicles.map((vehicle) => (
          <div key={vehicle.vehicleId} className="card card-body">
            <p className="text-lg font-semibold text-zinc-900">
              {vehicle.plateNumber}
            </p>
            <p className="mt-1 text-sm text-zinc-600">
              {vehicle.model} · {vehicle.fleet}
            </p>
          </div>
        ))}
      </div>
      <Link href="/charging/new" className="btn-primary">
        去充电上报
      </Link>
    </div>
  );
}
