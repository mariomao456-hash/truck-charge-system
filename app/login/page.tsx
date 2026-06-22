"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

import { SiteHeader } from "@/components/site-header";

const demoAccounts = [
  { role: "管理员", account: "admin", password: "admin123" },
  { role: "财务", account: "finance", password: "finance123" },
  { role: "司机", account: "13800001111", password: "driver123" },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/";

  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, password }),
      });
      const result = (await response.json()) as ApiResponse<{
        user: { role: string };
      }>;

      if (!result.ok) {
        throw new Error(result.error ?? "登录失败");
      }

      router.push(redirect);
      router.refresh();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "登录失败");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demo: (typeof demoAccounts)[number]) {
    setAccount(demo.account);
    setPassword(demo.password);
    setError("");
  }

  return (
    <div className="mx-auto mt-8 grid max-w-4xl gap-6 lg:grid-cols-[1fr_360px]">
      <form onSubmit={handleSubmit} className="card card-body">
        <h3 className="text-lg font-semibold text-zinc-900">账号登录</h3>
        <p className="mt-1 text-sm text-zinc-500">
          司机请使用手机号登录，财务和管理员使用对应账号。
        </p>

        <label className="mt-6 block space-y-2 text-sm">
          <span className="font-medium text-zinc-700">账号</span>
          <input
            className="form-input"
            value={account}
            onChange={(event) => setAccount(event.target.value)}
            placeholder="手机号或账号"
            autoComplete="username"
            required
          />
        </label>

        <label className="mt-4 block space-y-2 text-sm">
          <span className="font-medium text-zinc-700">密码</span>
          <input
            type="password"
            className="form-input"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {error ? (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full">
          {submitting ? "登录中..." : "登录"}
        </button>
      </form>

      <aside className="card card-body h-fit">
        <h3 className="text-sm font-semibold text-zinc-900">测试账号</h3>
        <p className="mt-1 text-xs text-zinc-500">点击可快速填入账号密码</p>
        <div className="mt-4 space-y-2">
          {demoAccounts.map((demo) => (
            <button
              key={demo.account}
              type="button"
              onClick={() => fillDemo(demo)}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-left text-sm transition hover:border-emerald-300 hover:bg-emerald-50"
            >
              <span className="font-medium text-zinc-900">{demo.role}</span>
              <span className="mt-0.5 block text-xs text-zinc-500">
                {demo.account} / {demo.password}
              </span>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}

export default function LoginPage() {
  return (
    <>
      <SiteHeader showNav={false} />
      <main className="page-main">
        <section className="text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-zinc-900">
            欢迎使用充电记账系统
          </h2>
          <p className="mt-3 text-zinc-600">
            登录后可进行充电上报、财务审核和报表导出。
          </p>
        </section>
        <Suspense
          fallback={
            <div className="mx-auto mt-8 max-w-md loading-pulse h-64" />
          }
        >
          <LoginForm />
        </Suspense>
      </main>
    </>
  );
}
