"use client";

import { useCallback, useEffect, useState } from "react";
import { StatCard } from "@/components/stat-card";
import { StatsRulesBanner } from "@/components/stats-rules-banner";
import { statsRuleCopy } from "@/lib/stats-config";

type Summary = {
  count: number;
  kwh: number;
  amount: number;
  avgPrice: number;
};

type StatsData = {
  pendingCount: number;
  rejectedCount: number;
  today: Summary;
  week: Summary;
  month: Summary;
  vehicles: Array<
    Summary & {
      plateNumber: string;
      model: string;
    }
  >;
  drivers: Array<
    Summary & {
      name: string;
      phone: string;
    }
  >;
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

function formatMoney(value: number) {
  return `¥${value.toFixed(2)}`;
}

const approvedHint = statsRuleCopy.report.body;

function renderPeriodSection(
  title: string,
  summary: Summary,
  extraHint?: string,
) {
  return (
    <section>
      <h3 className="mb-4 text-lg font-semibold text-zinc-900">{title}</h3>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={`${title}充电次数`}
          value={`${summary.count} 次`}
          hint={extraHint ?? approvedHint}
          accent="emerald"
        />
        <StatCard
          title={`${title}充电度数`}
          value={`${summary.kwh} kWh`}
          hint={approvedHint}
          accent="blue"
        />
        <StatCard
          title={`${title}充电金额`}
          value={formatMoney(summary.amount)}
          hint={approvedHint}
          accent="amber"
        />
        <StatCard
          title={`${title}平均电价`}
          value={`${summary.avgPrice.toFixed(2)} 元/度`}
          hint="金额 ÷ 度数"
        />
      </div>
    </section>
  );
}

export function StatsDashboard() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/stats");
      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("application/json")) {
        throw new Error("统计数据加载失败，请刷新后重试");
      }
      const result = (await response.json()) as ApiResponse<StatsData>;
      if (!result.ok || !result.data) {
        throw new Error(result.error ?? "加载统计数据失败");
      }
      setStats(result.data);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "加载统计数据失败",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  if (loading) {
    return <p className="text-sm text-zinc-500">统计数据加载中...</p>;
  }

  if (error) {
    return (
      <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
      </p>
    );
  }

  if (!stats) {
    return null;
  }

  const auditHint = `当前待审核 ${stats.pendingCount} 条，已驳回 ${stats.rejectedCount} 条（均不计入本页）`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatsRulesBanner variant="report" />
        <button
          type="button"
          onClick={() => void loadStats()}
          className="btn-secondary shrink-0 px-3 py-2 text-sm"
        >
          刷新数据
        </button>
      </div>

      {renderPeriodSection("今日", stats.today)}
      {renderPeriodSection("本周", stats.week)}
      {renderPeriodSection("本月", stats.month, auditHint)}

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="card card-body">
          <h3 className="text-lg font-semibold text-zinc-900">单车统计</h3>
          <p className="mt-1 text-sm text-zinc-500">
            历史累计 · 仅已通过记录
          </p>
          {stats.vehicles.length === 0 ? (
            <p className="mt-6 text-sm text-zinc-500">暂无数据</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-zinc-200 text-zinc-500">
                  <tr>
                    <th className="px-2 py-2 font-medium">车牌号</th>
                    <th className="px-2 py-2 font-medium">次数</th>
                    <th className="px-2 py-2 font-medium">度数</th>
                    <th className="px-2 py-2 font-medium">金额</th>
                    <th className="px-2 py-2 font-medium">均价</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.vehicles.map((item) => (
                    <tr key={item.plateNumber} className="border-b border-zinc-100">
                      <td className="px-2 py-2 font-medium text-zinc-900">
                        {item.plateNumber}
                      </td>
                      <td className="px-2 py-2">{item.count}</td>
                      <td className="px-2 py-2">{item.kwh}</td>
                      <td className="px-2 py-2">{formatMoney(item.amount)}</td>
                      <td className="px-2 py-2">
                        {item.avgPrice.toFixed(2)} 元/度
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card card-body">
          <h3 className="text-lg font-semibold text-zinc-900">司机统计</h3>
          <p className="mt-1 text-sm text-zinc-500">
            历史累计 · 仅已通过记录
          </p>
          {stats.drivers.length === 0 ? (
            <p className="mt-6 text-sm text-zinc-500">暂无数据</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-zinc-200 text-zinc-500">
                  <tr>
                    <th className="px-2 py-2 font-medium">司机</th>
                    <th className="px-2 py-2 font-medium">次数</th>
                    <th className="px-2 py-2 font-medium">度数</th>
                    <th className="px-2 py-2 font-medium">金额</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.drivers.map((item) => (
                    <tr key={item.phone} className="border-b border-zinc-100">
                      <td className="px-2 py-2 font-medium text-zinc-900">
                        {item.name}
                      </td>
                      <td className="px-2 py-2">{item.count}</td>
                      <td className="px-2 py-2">{item.kwh}</td>
                      <td className="px-2 py-2">{formatMoney(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
