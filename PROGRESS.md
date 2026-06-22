# 项目进展记录

> 最后更新：2026-06-22  
> **完整开发历程见** [`docs/DEVELOPMENT-JOURNAL.md`](docs/DEVELOPMENT-JOURNAL.md)

## 项目信息

- **项目名称**：truck-charge-system（新能源重卡充电记账系统）
- **技术栈**：Next.js 16 + TypeScript + Tailwind + Prisma 7 + SQLite
- **形态**：多租户 SaaS
- **生产地址**：https://truck.hddjxzl.com

## 已完成

### V1.0 核心功能

- [x] 车辆/司机管理
- [x] 充电上报 + 我的记录
- [x] 财务审核 + 统计分析
- [x] Excel 导出 + 登录权限

### 多租户 SaaS（2026-06-21）

- [x] Organization + SUPER_ADMIN + 租户隔离
- [x] 平台管理 `/platform`（创建公司、开通管理员）
- [x] 财务账号 `/finance-users`
- [x] 生产建超管 `scripts/create-super-admin.ts`

### 生产部署（2026-06-22）

- [x] 腾讯云 Ubuntu + PM2 + Nginx
- [x] 子域名 truck.hddjxzl.com
- [x] 图片上传 + Nginx `/uploads/` 静态托管
- [ ] HTTPS（待完成或进行中）
- [ ] 微信公众号对接（见 `docs/WECHAT-INTEGRATION.md`）

## 本地测试账号（仅 seed，生产勿用）

| 账号 | 密码 | 角色 |
|------|------|------|
| superadmin | super123 | 超管 |
| admin@demo1 | admin123 | 公司管理员 |
| finance@demo1 | finance123 | 财务 |
| 13800001111 | driver123 | 司机 |

## 常用命令

```powershell
npm run dev      # 本地开发
npm run db:seed  # 重置测试数据（仅本地）
npm run build    # 生产构建
```

```powershell
# Windows 打包上传（见 DEPLOY-TENCENT.md）
powershell -ExecutionPolicy Bypass -File scripts\pack-for-deploy.ps1
```

## 业务流程

1. 超管 → `/platform` 创建公司
2. 公司管理员 → 司机/车辆/财务账号
3. 司机 → `/charging/new` 上报
4. 财务 → `/review` 审核
5. 报表 → `/reports`
