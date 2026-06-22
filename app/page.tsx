import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { PageHeader } from "@/components/page-header";
import { WorkstationSummary } from "@/components/workstation-summary";
import { getSessionUser } from "@/lib/auth";
import {
  fetchChargeSummary,
  parseSummaryPeriod,
} from "@/lib/summary-utils";
import type { UserRole } from "@/generated/prisma/client";

const quickActions = [
  {
    href: "/charging/new",
    title: "新增充电记录",
    description: "录入车牌、电量、金额和充电凭证",
    roles: ["DRIVER", "ADMIN"] as UserRole[],
    icon: "⚡",
  },
  {
    href: "/charging/mine",
    title: "我的记录",
    description: "查看、编辑或删除待审核的充电记录",
    roles: ["DRIVER", "ADMIN"] as UserRole[],
    icon: "📋",
  },
  {
    href: "/charging/vehicles",
    title: "我的常用车辆",
    description: "维护常开车辆，充电上报时选择对应车牌",
    roles: ["DRIVER", "ADMIN"] as UserRole[],
    icon: "🚛",
  },
  {
    href: "/review",
    title: "财务审核",
    description: "审核待处理充电记录，支持通过或驳回",
    roles: ["FINANCE", "ADMIN"] as UserRole[],
    icon: "✅",
  },
  {
    href: "/reports",
    title: "费用报表",
    description: "查看统计数据并导出 Excel",
    roles: ["FINANCE", "ADMIN"] as UserRole[],
    icon: "📊",
  },
  {
    href: "/trucks",
    title: "管理车辆档案",
    description: "维护车牌、车型、所属车队和车辆状态",
    roles: ["ADMIN"] as UserRole[],
    icon: "🔧",
  },
  {
    href: "/drivers",
    title: "管理司机档案",
    description: "维护司机姓名、手机号和所属车队",
    roles: ["ADMIN"] as UserRole[],
    icon: "👤",
  },
  {
    href: "/finance-users",
    title: "管理财务账号",
    description: "创建财务登录账号，用于审核、报表和导出",
    roles: ["ADMIN"] as UserRole[],
    icon: "💼",
  },
  {
    href: "/platform",
    title: "平台管理",
    description: "创建运输公司并开通管理员账号",
    roles: ["SUPER_ADMIN"] as UserRole[],
    icon: "🏢",
  },
];

type HomeProps = {
  searchParams: Promise<{ period?: string }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const period = parseSummaryPeriod(params.period);
  const user = await getSessionUser();

  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isDriver = user?.role === "DRIVER";
  const driverId = isDriver ? user.driverId : null;

  const summary =
    user?.organizationId && !isSuperAdmin
      ? await fetchChargeSummary({
          organizationId: user.organizationId,
          period,
          driverId,
        })
      : { count: 0, kwh: 0, amount: 0 };

  const visibleActions = user
    ? quickActions.filter((action) => action.roles.includes(user.role))
    : quickActions;

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <PageHeader
          title="工作台"
          description={
            isSuperAdmin
              ? "平台账号仅用于管理各运输公司，不展示业务汇总数据。"
              : isDriver
                ? "查看本人充电进度（含待审核与已通过）。审核通过后由财务计入正式报表。"
                : "查看全公司充电进度（含待审核与已通过）。正式费用请见「费用报表」。"
          }
        />

        {isSuperAdmin ? (
          <div className="card card-body mb-8 border-emerald-200 bg-emerald-50 text-sm text-emerald-900">
            请前往
            <Link href="/platform" className="mx-1 font-medium underline">
              平台管理
            </Link>
            创建公司并开通管理员。各公司数据相互隔离，平台账号不能审核或导出业务数据。
          </div>
        ) : (
          <WorkstationSummary
            period={period}
            scopeLabel={isDriver ? "my" : "all"}
            showReportLink={!isDriver}
            summary={summary}
          />
        )}

        <section>
          <h3 className="mb-4 text-lg font-semibold text-zinc-900">快捷入口</h3>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="card group p-5 transition hover:border-emerald-300 hover:shadow-md"
              >
                <span className="text-2xl" aria-hidden>
                  {action.icon}
                </span>
                <h4 className="mt-3 text-base font-semibold text-zinc-900 group-hover:text-emerald-800">
                  {action.title}
                </h4>
                <p className="mt-2 text-sm leading-6 text-zinc-600">
                  {action.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
