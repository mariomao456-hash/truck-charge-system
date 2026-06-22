"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";

type Organization = {
  id: string;
  name: string;
  contactName: string | null;
  contactPhone: string | null;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  adminAccount: string | null;
  adminPassword: string | null;
  adminStatus: "ACTIVE" | "INACTIVE" | null;
  _count: {
    users: number;
    drivers: number;
    vehicles: number;
    chargeRecords: number;
  };
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

export default function PlatformPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [adminOrgId, setAdminOrgId] = useState<string | null>(null);

  const loadOrganizations = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/platform/organizations");
      const result = (await response.json()) as ApiResponse<Organization[]>;
      if (!result.ok) {
        setError(result.error ?? "加载失败");
        return;
      }
      setOrganizations(result.data ?? []);
      setError(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrganizations();
  }, [loadOrganizations]);

  async function handleCreateOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    setCreating(true);
    setMessage(null);
    setError(null);

    const form = new FormData(formEl);
    const response = await fetch("/api/platform/organizations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        contactName: form.get("contactName"),
        contactPhone: form.get("contactPhone"),
      }),
    });
    const result = (await response.json()) as ApiResponse<Organization>;

    setCreating(false);
    if (!result.ok) {
      setError(result.error ?? "创建失败");
      return;
    }

    setMessage(`公司已创建：${result.data?.name}。请在下方向该公司开通管理员账号。`);
    formEl.reset();
    await loadOrganizations();
  }

  async function handleCreateAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!adminOrgId) {
      return;
    }

    const formEl = event.currentTarget;
    const targetOrgId = adminOrgId;
    setCreatingAdmin(true);
    setMessage(null);
    setError(null);

    const form = new FormData(formEl);
    const response = await fetch(
      `/api/platform/organizations/${targetOrgId}/admins`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          account: form.get("account"),
          password: form.get("password"),
        }),
      },
    );
    const result = (await response.json()) as ApiResponse<{
      account: string;
      initialPassword: string;
    }>;

    setCreatingAdmin(false);
    if (!result.ok) {
      setError(result.error ?? "创建管理员失败");
      return;
    }

    setMessage(
      `管理员已开通：${result.data?.account}，初始密码 ${result.data?.initialPassword}`,
    );
    setAdminOrgId(null);
    formEl.reset();
    await loadOrganizations();
  }

  async function toggleOrganizationStatus(org: Organization) {
    setMessage(null);
    setError(null);
    const nextStatus = org.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const response = await fetch("/api/platform/organizations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: org.id, status: nextStatus }),
    });
    const result = (await response.json()) as ApiResponse<Organization>;
    if (!result.ok) {
      setError(result.error ?? "更新状态失败");
      return;
    }
    setMessage(`「${org.name}」已${nextStatus === "ACTIVE" ? "启用" : "停用"}`);
    await loadOrganizations();
  }

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <PageHeader
          title="平台管理"
          description="创建运输公司、开通首个管理员账号。平台账号不能操作各公司的业务数据。"
        />

        {message ? (
          <div className="card card-body mb-6 border-emerald-200 bg-emerald-50 text-sm text-emerald-900">
            {message}
          </div>
        ) : null}
        {error ? (
          <div className="card card-body mb-6 border-red-200 bg-red-50 text-sm text-red-900">
            {error}
          </div>
        ) : null}

        <section className="card card-body mb-8">
          <h3 className="text-lg font-semibold text-zinc-900">新建公司</h3>
          <form
            className="mt-4 grid gap-4 sm:grid-cols-2"
            onSubmit={(event) => void handleCreateOrganization(event)}
          >
            <label className="block text-sm">
              <span className="text-zinc-700">公司名称 *</span>
              <input
                name="name"
                required
                className="input mt-1 w-full"
                placeholder="例如：华南运输有限公司"
              />
            </label>
            <label className="block text-sm">
              <span className="text-zinc-700">联系人</span>
              <input name="contactName" className="input mt-1 w-full" />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="text-zinc-700">联系电话</span>
              <input name="contactPhone" className="input mt-1 w-full" />
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={creating}
                className="btn-primary"
              >
                {creating ? "创建中..." : "创建公司"}
              </button>
            </div>
          </form>
        </section>

        <section>
          <h3 className="mb-4 text-lg font-semibold text-zinc-900">公司列表</h3>
          {loading ? (
            <p className="text-sm text-zinc-500">加载中...</p>
          ) : organizations.length === 0 ? (
            <p className="text-sm text-zinc-500">暂无公司，请先创建。</p>
          ) : (
            <div className="space-y-4">
              {organizations.map((org) => (
                <div key={org.id} className="card card-body">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="text-base font-semibold text-zinc-900">
                        {org.name}
                        <span
                          className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                            org.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {org.status === "ACTIVE" ? "正常" : "已停用"}
                        </span>
                      </h4>
                      <p className="mt-1 text-sm text-zinc-600">
                        用户 {org._count.users} · 司机 {org._count.drivers} ·
                        车辆 {org._count.vehicles} · 充电记录{" "}
                        {org._count.chargeRecords}
                      </p>
                      {org.adminAccount ? (
                        <div className="mt-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-sm text-emerald-900">
                          <p>
                            管理员账号：
                            <span className="font-medium">{org.adminAccount}</span>
                          </p>
                          <p className="mt-1">
                            初始/当前密码：
                            <span className="font-medium">
                              {org.adminPassword || "—（管理员已改密或未记录）"}
                            </span>
                          </p>
                          {org.adminStatus === "INACTIVE" ? (
                            <p className="mt-1 text-amber-800">该管理员账号已停用</p>
                          ) : null}
                        </div>
                      ) : (
                        <p className="mt-1 text-sm text-amber-800">
                          尚未开通管理员，请点右侧按钮创建首个管理员
                        </p>
                      )}
                      {org.contactName || org.contactPhone ? (
                        <p className="mt-1 text-xs text-zinc-500">
                          联系人：{org.contactName ?? "—"} ·{" "}
                          {org.contactPhone ?? "—"}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {org.adminAccount ? (
                        <span className="inline-flex items-center rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-500">
                          已开通管理员
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => {
                            setAdminOrgId(org.id);
                            setError(null);
                          }}
                        >
                          开通管理员
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => void toggleOrganizationStatus(org)}
                      >
                        {org.status === "ACTIVE" ? "停用" : "启用"}
                      </button>
                    </div>
                  </div>

                  {!org.adminAccount && adminOrgId === org.id ? (
                    <form
                      className="mt-4 grid gap-3 border-t border-zinc-100 pt-4 sm:grid-cols-2"
                      onSubmit={(event) => void handleCreateAdmin(event)}
                    >
                      <label className="block text-sm">
                        <span className="text-zinc-700">管理员账号 *</span>
                        <input
                          name="account"
                          required
                          className="input mt-1 w-full"
                          placeholder="例如：admin@company"
                        />
                      </label>
                      <label className="block text-sm">
                        <span className="text-zinc-700">初始密码 *</span>
                        <input
                          name="password"
                          type="text"
                          required
                          minLength={6}
                          className="input mt-1 w-full"
                          placeholder="至少 6 位"
                        />
                      </label>
                      <div className="flex gap-2 sm:col-span-2">
                        <button
                          type="submit"
                          className="btn-primary"
                          disabled={creatingAdmin}
                        >
                          {creatingAdmin ? "开通中..." : "确认开通"}
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setAdminOrgId(null)}
                        >
                          取消
                        </button>
                      </div>
                    </form>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
