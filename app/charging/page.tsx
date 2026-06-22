import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

const actions = [
  {
    href: "/charging/new",
    title: "充电上报",
    description: "填写充电信息并上传凭证，提交后进入待审核状态",
  },
  {
    href: "/charging/mine",
    title: "我的记录",
    description: "查看历史记录，编辑或删除尚未审核的记录",
  },
  {
    href: "/charging/vehicles",
    title: "我的常用车辆",
    description: "维护您常开的车辆，充电上报时从这里选择车牌",
  },
];

export default function ChargingHubPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-zinc-900">充电记录</h2>
          <p className="mt-3 max-w-2xl text-zinc-600">
            司机可以在这里提交充电记录，也可以查看和管理自己的历史记录。
          </p>
        </section>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
            >
              <h3 className="text-lg font-semibold text-zinc-900">
                {action.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-zinc-600">
                {action.description}
              </p>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
