# 多租户改造任务清单

> 目标：支持多公司、多车队独立使用；平台方（SUPER_ADMIN）开通公司与管理员；业务数据按 `organizationId` 隔离。

## 角色定义

| 角色 | 代码 | 归属 | 职责 |
|------|------|------|------|
| 超级管理员 | `SUPER_ADMIN` | 平台（无 organizationId） | 创建/停用公司；为公司创建首个管理员 |
| 公司管理员 | `ADMIN` | 单个 Organization | 本公司司机、车辆、财务账号 |
| 财务 | `FINANCE` | 单个 Organization | 本公司审核、报表、导出 |
| 司机 | `DRIVER` | 单个 Organization | 本公司充电上报 |

**注意**：`fleet` 字段仍表示「车队名称」，公司边界用 `organizationId`，不要用 fleet 字符串区分公司。

---

## 阶段 1：数据模型与租户骨架（进行中）

- [x] 新增 `Organization` 表
- [x] `UserRole` 增加 `SUPER_ADMIN`
- [x] `User` / `Driver` / `Vehicle` / `ChargeRecord` 增加 `organizationId`
- [x] 唯一约束改为租户内唯一（手机号、车牌、账号）
- [x] `lib/tenant-utils.ts` 租户工具
- [x] 登录/session 写入 `organizationId` Cookie
- [x] `/platform/*` 路由仅 SUPER_ADMIN
- [ ] 全部业务 API 加 `organizationId` 过滤（见阶段 2 清单）

### 涉及文件

| 文件 | 改动 |
|------|------|
| `prisma/schema.prisma` | Organization、organizationId、枚举 |
| `prisma/migrations/*` | 数据库迁移 |
| `lib/tenant-utils.ts` | 新建 |
| `lib/auth.ts` | Session 含 organizationId |
| `lib/auth-config.ts` | SUPER_ADMIN 标签、/platform 规则 |
| `app/api/auth/login/route.ts` | 校验公司状态、写 org Cookie |
| `app/api/auth/session/route.ts` | 返回 organization 信息 |

---

## 阶段 2：业务 API 租户隔离（必做，防串数据）

每个 `findMany` / `findFirst` / `update` / `delete` 必须带 `organizationId`（SUPER_ADMIN 不直接访问业务 API）。

| 模块 | 文件 | 状态 |
|------|------|------|
| 充电记录列表/创建 | `app/api/charge-records/route.ts` | 待完成 |
| 充电记录详情/改删 | `app/api/charge-records/[id]/route.ts` | 待完成 |
| 财务更正 | `app/api/charge-records/finance/[id]/route.ts` | 待完成 |
| 审核 | `app/api/charge-records/review/[id]/route.ts` | 待完成 |
| 批量审核 | `app/api/charge-records/batch-review/route.ts` | 待完成 |
| 司机 CRUD | `app/api/drivers/route.ts`, `[id]/route.ts` | 待完成 |
| 车辆 CRUD | `app/api/vehicles/route.ts`, `[id]/route.ts` | 待完成 |
| 司机车辆关联 | `app/api/driver-vehicles/*` | 待完成 |
| 导出 | `app/api/export/route.ts` | 待完成 |
| 统计 | `app/api/stats/route.ts` | 待完成 |
| 工作台汇总 | `lib/summary-utils.ts` | 待完成 |
| 审核/更正逻辑 | `lib/review-utils.ts`, `lib/finance-amend-utils.ts` | 待完成 |
| 上传 | `app/api/upload/route.ts` | 可选：路径加 org 前缀 |
| 服务端页面 | `app/charging/[id]/edit`, `app/review/[id]/edit` | 待完成 |

### 统一写法

```typescript
import { requireOrganizationId, withOrganizationId } from "@/lib/tenant-utils";

const organizationId = requireOrganizationId(session);
await prisma.chargeRecord.findMany({
  where: { organizationId, ...otherFilters },
});
```

---

## 阶段 3：平台管理（SUPER_ADMIN）

| 功能 | 路径 | 状态 |
|------|------|------|
| 公司列表/创建/停用 | `GET/POST /api/platform/organizations` | 骨架 |
| 为公司创建管理员 | `POST /api/platform/organizations/[id]/admins` | 骨架 |
| 平台管理页 | `/platform` | 骨架 |
| 导航入口 | `components/site-header.tsx` | 待完成 |
| 操作审计 `createdById` | User 表扩展 | 可选 |

**规则**：
- 列表 API 不返回 `SUPER_ADMIN` 账号
- 创建管理员时密码仅创建时展示一次（或沿用 displayPassword 策略，仅平台可见）

---

## 阶段 4：公司内账号管理（ORG ADMIN）

| 功能 | 说明 |
|------|------|
| ADMIN 创建 FINANCE | 现有司机管理扩展或独立「账号管理」 |
| ADMIN 不能创建 ADMIN | 仅 SUPER_ADMIN 可创建公司管理员 |
| 重置密码 / 停用 | 本公司范围内 |

涉及：`app/drivers` 或新建 `/settings/users`

---

## 阶段 5：前端与体验

| 项 | 说明 |
|----|------|
| 登录页 | 可选：公司代码/子域名（后期） |
| 页头显示当前公司名 | `site-header` |
| 超管无业务菜单 | 不显示审核、司机管理等 |
| 错误提示 | 跨租户访问统一 404 |

---

## 阶段 6：部署与迁移

| 项 | 说明 |
|----|------|
| 生产禁止 `db:seed` | 用平台超管创建公司 |
| 旧数据迁移 | 挂到「默认公司」Organization |
| 备份 | 按整库；后期可按 org 导出 |
| PostgreSQL | 多租户并发大时迁移 PG |

---

## 阶段 7：安全加固（与多租户并行）

- [ ] Cookie `secure: true`（HTTPS）
- [ ] 生产禁用默认 seed 密码
- [ ] `/platform` IP 白名单（可选）
- [ ] 上传文件按 org 分目录或私有存储
- [ ] 审计日志表

---

## 测试清单

- [ ] 公司 A 管理员看不到公司 B 的司机/车辆/充电记录
- [ ] 公司 A 财务导出仅含 A 的数据
- [ ] SUPER_ADMIN 可创建公司 + 管理员；不能访问 `/review`
- [ ] 停用公司后该公司账号无法登录
- [ ] 同一公司内车牌、手机号唯一；不同公司可重复（若业务允许）

---

## 当前 seed 测试账号（开发环境）

| 账号 | 密码 | 角色 | 公司 |
|------|------|------|------|
| superadmin | super123 | SUPER_ADMIN | — |
| admin@demo1 | admin123 | ADMIN | 演示运输一公司 |
| finance@demo1 | finance123 | FINANCE | 演示运输一公司 |
| 13800001111 | driver123 | DRIVER | 演示运输一公司 |
| admin@demo2 | admin123 | ADMIN | 演示运输二公司 |

平台管理入口：`/platform`（仅 superadmin 登录可见）
