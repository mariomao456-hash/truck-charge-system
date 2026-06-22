"use client";

import { useCallback, useEffect, useState } from "react";
import { userStatusLabels } from "@/lib/labels";
import { StatusBadge } from "@/components/status-badge";

type UserStatus = "ACTIVE" | "INACTIVE";

type FinanceUser = {
  id: string;
  account: string;
  password: string;
  status: UserStatus;
  createdAt: string;
};

type FinanceUserForm = {
  account: string;
  password: string;
  status: UserStatus;
};

const emptyForm: FinanceUserForm = {
  account: "",
  password: "",
  status: "ACTIVE",
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

function getStatusTone(status: UserStatus) {
  return status === "ACTIVE" ? "green" : "gray";
}

function formatRequestError(error: unknown) {
  if (error instanceof TypeError && error.message === "Failed to fetch") {
    return "无法连接服务器，请确认开发服务已启动";
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "操作失败，请稍后重试";
}

async function readApiResponse<T>(response: Response): Promise<T> {
  const result = (await response.json()) as ApiResponse<T>;
  if (!result.ok) {
    throw new Error(result.error ?? "操作失败");
  }
  if (result.data === undefined) {
    throw new Error("服务器未返回有效数据");
  }
  return result.data;
}

export function FinanceUserManager() {
  const [users, setUsers] = useState<FinanceUser[]>([]);
  const [form, setForm] = useState<FinanceUserForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadUsers = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) {
      setLoading(true);
    }
    setError("");

    try {
      const response = await fetch("/api/finance-users", { cache: "no-store" });
      const data = await readApiResponse<FinanceUser[]>(response);
      setUsers(data);
    } catch (loadError) {
      setError(formatRequestError(loadError));
    } finally {
      if (!options?.silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  function resetFormFields() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function startEdit(user: FinanceUser) {
    setEditingId(user.id);
    setForm({
      account: user.account,
      password: "",
      status: user.status,
    });
    setMessage("");
    setError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    setSubmitting(true);
    setMessage("");
    setError("");

    try {
      if (editingId) {
        const payload: Record<string, unknown> = { status: form.status };
        if (form.password.trim()) {
          payload.password = form.password.trim();
        }

        const response = await fetch(`/api/finance-users/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          cache: "no-store",
        });
        await readApiResponse<FinanceUser>(response);
        setMessage("财务账号已更新");
      } else {
        const response = await fetch("/api/finance-users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            account: form.account.trim(),
            password: form.password.trim(),
          }),
          cache: "no-store",
        });
        const created = await readApiResponse<FinanceUser>(response);
        setMessage(`财务账号已创建：${created.account}`);
        formEl.reset();
      }

      resetFormFields();
      await loadUsers({ silent: true });
    } catch (submitError) {
      setError(formatRequestError(submitError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <form onSubmit={(event) => void handleSubmit(event)} className="card card-body h-fit">
        <h3 className="text-lg font-semibold text-zinc-900">
          {editingId ? "编辑财务账号" : "新增财务账号"}
        </h3>
        <p className="mt-1 text-sm text-zinc-500">
          财务账号可登录后进行审核、报表和导出。管理员也可自行审核。
        </p>

        <label className="mt-5 block space-y-2 text-sm">
          <span className="font-medium text-zinc-700">登录账号 *</span>
          <input
            className="form-input"
            value={form.account}
            onChange={(event) =>
              setForm((current) => ({ ...current, account: event.target.value }))
            }
            placeholder="例如：finance@company"
            disabled={Boolean(editingId)}
            required={!editingId}
          />
        </label>

        <label className="mt-4 block space-y-2 text-sm">
          <span className="font-medium text-zinc-700">
            {editingId ? "新密码（留空则不修改）" : "登录密码 *"}
          </span>
          <input
            type="text"
            className="form-input"
            value={form.password}
            onChange={(event) =>
              setForm((current) => ({ ...current, password: event.target.value }))
            }
            placeholder="至少 6 位"
            required={!editingId}
            minLength={editingId ? undefined : 6}
          />
        </label>

        {editingId ? (
          <label className="mt-4 block space-y-2 text-sm">
            <span className="font-medium text-zinc-700">账号状态</span>
            <select
              className="form-input"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as UserStatus,
                }))
              }
            >
              <option value="ACTIVE">正常</option>
              <option value="INACTIVE">停用</option>
            </select>
          </label>
        ) : null}

        {message ? (
          <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {message}
          </p>
        ) : null}
        {error ? (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex gap-2">
          <button type="submit" disabled={submitting} className="btn-primary flex-1">
            {submitting ? "保存中..." : editingId ? "保存修改" : "创建账号"}
          </button>
          {editingId ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={resetFormFields}
            >
              取消
            </button>
          ) : null}
        </div>
      </form>

      <section className="card card-body">
        <h3 className="text-lg font-semibold text-zinc-900">本公司财务账号</h3>
        <p className="mt-1 text-sm text-zinc-500">
          仅展示当前公司的财务角色账号，不含司机和管理员。
        </p>

        {loading ? (
          <p className="mt-6 text-sm text-zinc-500">加载中...</p>
        ) : users.length === 0 ? (
          <p className="mt-6 text-sm text-zinc-500">暂无财务账号，请在左侧创建。</p>
        ) : (
          <div className="mt-4 space-y-3">
            {users.map((user) => (
              <div
                key={user.id}
                className="rounded-xl border border-zinc-200 px-4 py-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-zinc-900">{user.account}</span>
                      <StatusBadge
                        label={userStatusLabels[user.status]}
                        tone={getStatusTone(user.status)}
                      />
                    </div>
                    <p className="mt-1 text-sm text-zinc-600">
                      初始/当前密码：{user.password || "—"}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      创建于 {new Date(user.createdAt).toLocaleString("zh-CN")}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => startEdit(user)}
                  >
                    编辑
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
