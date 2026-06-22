# 开发全过程记录（Development Journal）

> **用途**：保存从 0 到上线的完整开发历程，供后续在本项目 / 本聊天中继续迭代时查阅。  
> **最后更新**：2026-06-22  
> **生产域名**：`https://truck.hddjxzl.com`（子域名）  
> **主域名**：`hddjxzl.com`

---

## 1. 如何在 Cursor 里继续迭代

| 方式 | 说明 |
|------|------|
| **继续本聊天** | Cursor 会保留对话上下文；新需求直接在本界面描述即可 |
| **查阅本文档** | 部署参数、踩坑、命令都在此，避免重复排查 |
| **部署清单** | 日常上线看 [`DEPLOY-TENCENT.md`](./DEPLOY-TENCENT.md) |
| **多租户设计** | 见 [`MULTI-TENANT-PLAN.md`](./MULTI-TENANT-PLAN.md) |
| **微信公众号** | 见 [`WECHAT-INTEGRATION.md`](./WECHAT-INTEGRATION.md)（待对接） |

**给 AI 助手的提示语（可复制）：**

```text
请先阅读 docs/DEVELOPMENT-JOURNAL.md 和 docs/DEPLOY-TENCENT.md，
了解项目背景、生产环境 truck.hddjxzl.com 和已有部署方式，再帮我改代码。
```

---

## 2. 项目概述

| 项目 | 内容 |
|------|------|
| 名称 | truck-charge-system（新能源重卡充电记账系统） |
| 形态 | 多租户 SaaS |
| 技术栈 | Next.js 16 + TypeScript + Tailwind + Prisma 7 + SQLite |
| 本地路径 | `C:\Users\Acer\truck-charge-system` |
| 服务器路径 | `/var/www/truck-charge-system` |

### 角色与入口

| 角色 | 谁创建 | 入口 |
|------|--------|------|
| 超级管理员 SUPER_ADMIN | 部署时脚本创建 | `/platform` |
| 公司管理员 ADMIN | 超管在平台开通 | 各公司业务页 |
| 财务 FINANCE | 公司管理员 | `/finance-users` |
| 司机 DRIVER | 公司管理员 | `/drivers` |

---

## 3. 功能开发时间线

### Phase 1～4（V1.0 核心，2026-06-20 前）

- [x] 车辆 / 司机管理
- [x] 充电上报 + 我的记录
- [x] 财务审核 + 统计分析
- [x] Excel 导出 + 账号密码登录 + 路由权限

### 多租户改造（2026-06-21）

- [x] Schema：`Organization`、`SUPER_ADMIN`、`organizationId`
- [x] 迁移：`20260621065316_multi_tenant`
- [x] `lib/tenant-utils.ts` + 业务 API 租户过滤
- [x] 平台管理 `/platform` + 创建公司 / 开通管理员
- [x] 超管公司列表显示管理员账号与初始密码（`displayPassword`）
- [x] 财务账号 `/finance-users`
- [x] Seed 测试账号（**仅本地**，生产禁止 seed）
- [x] `scripts/create-super-admin.ts` 生产建超管

### 腾讯云生产部署（2026-06-21～22）

- [x] 轻量服务器 Ubuntu + Node 20 + PM2 + Nginx
- [x] Windows zip 打包上传（无 Git 方案）
- [x] 超管登录、创建公司、司机上报、图片上传
- [x] 子域名 `truck.hddjxzl.com` DNS + Nginx
- [x] Nginx 直接托管 `/uploads/`（修复图片 404）
- [ ] HTTPS（Certbot 或腾讯云 SSL，按实际需要完成）
- [ ] 微信公众号菜单 / OAuth（见 WECHAT-INTEGRATION.md）

---

## 4. 生产环境信息

> ⚠️ **勿将真实密码提交到 Git。** 下方账号仅作结构说明，密码以服务器 / 密码管理器为准。

| 项目 | 值 |
|------|-----|
| 云厂商 | 腾讯云轻量应用服务器 |
| 公网 IP | `203.195.202.157` |
| SSH 用户 | `ubuntu` |
| 实例名 | OpenClaw(Clawdbot)-elfE |
| 项目目录 | `/var/www/truck-charge-system` |
| PM2 进程名 | `truck-charge` |
| 访问地址 | `https://truck.hddjxzl.com`（或 `http://203.195.202.157`） |
| 数据库 | SQLite `prisma/dev.db` |
| 图片目录 | `public/uploads/` |
| 环境变量 | `.env`（由 `.env.production.example` 复制） |

### Nginx 配置位置

- 文件：`/etc/nginx/sites-available/truck-charge`
- 示例：[`docs/nginx/truck-charge.conf.example`](./nginx/truck-charge.conf.example)

### 必须持久化（更新代码时禁止覆盖/删除）

- `prisma/dev.db`
- `public/uploads/`
- `.env`

---

## 5. 部署踩坑与解决方案（重要）

### 5.1 Windows 打包脚本乱码

**现象**：`pack-for-deploy.ps1` 报「字符串缺少终止符」  
**原因**：PowerShell 中文编码问题  
**解决**：脚本已改为英文提示；或用手动 PowerShell 打包命令（见 DEPLOY-TENCENT.md §6.4）

### 5.2 解压后 Permission denied（build 失败）

**现象**：`EACCES: scandir '.../app/api/auth'`  
**原因**：腾讯云文件管理解压后 `app/api` 目录缺 `x` 权限（显示 `drw-r--r--`）  
**解决**：

```bash
sudo chown -R ubuntu:ubuntu /var/www/truck-charge-system
sudo find /var/www/truck-charge-system -type d -exec chmod 755 {} \;
# 注意：不要对 node_modules 全量 chmod 644，会破坏 next 可执行权限
npm install && chmod +x node_modules/.bin/*
```

### 5.3 next: Permission denied

**原因**：曾对全项目 `find -type f -exec chmod 644`  
**解决**：`npm install && chmod +x node_modules/.bin/*`

### 5.4 图片上传成功但预览裂图（404）

**现象**：`public/uploads/` 有文件，但 `/uploads/xxx.jpg` 返回 Next.js 404  
**原因**：Next.js 16 生产环境未正确提供运行时写入的 public 静态文件  
**解决**：Nginx 增加 `location /uploads/` 直接 alias 到磁盘（**不要写两段重复的 location**）

### 5.5 Nginx duplicate location "/uploads/"

**原因**：多次粘贴配置导致重复  
**解决**：用 `sudo tee` 整文件覆盖，见 `docs/nginx/truck-charge.conf.example`

### 5.6 超管已存在 / 密码不对

**现象**：`create-super-admin.ts` 提示已存在，新密码不生效  
**解决**：使用 `scripts/reset-super-admin.ts` 重置密码（见下方脚本说明）

### 5.7 浏览器打不开但服务器 curl 正常

**原因**：腾讯云防火墙未放行 80 / 443  
**解决**：控制台 → 防火墙 → 放行 TCP 80、443

---

## 6. 常用命令速查

### 本地 Windows 打包

```powershell
cd C:\Users\Acer\truck-charge-system
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$tempDir = "$env:TEMP\truck-charge-pack-$timestamp"
$outputZip = "C:\Users\Acer\truck-charge-system\truck-charge-deploy-$timestamp.zip"
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
robocopy . $tempDir /MIR /XD node_modules .next .git /XF *.zip /NFL /NDL /NJH /NJS
Compress-Archive -Path "$tempDir\*" -DestinationPath $outputZip -Force
Remove-Item -Recurse -Force $tempDir
Write-Host "Done:" $outputZip
```

### 服务器更新代码（zip 方式）

```bash
cd /var/www/truck-charge-system
cp prisma/dev.db "prisma/backups/dev.db.$(date +%Y%m%d-%H%M)"
cd /home/ubuntu && unzip -o truck-charge-deploy*.zip -d /var/www/truck-charge-system
cd /var/www/truck-charge-system
npm install && chmod +x node_modules/.bin/*
npx prisma migrate deploy
npm run build
pm2 restart truck-charge
```

### 生产建超管 / 重置密码

```bash
# 新建（仅当不存在）
npx tsx scripts/create-super-admin.ts superadmin <强密码>

# 重置已有超管密码
npx tsx scripts/reset-super-admin.ts superadmin <新密码>
```

### 健康检查

```bash
pm2 status
curl -I http://127.0.0.1/login
curl -I http://127.0.0.1/uploads/<某个文件名>.jpg
```

---

## 7. 本地测试账号（仅 seed，生产勿用）

执行 `npm run db:seed` 后可用：

| 账号 | 密码 | 角色 |
|------|------|------|
| superadmin | super123 | 超管 |
| admin@demo1 | admin123 | 公司管理员 |
| finance@demo1 | finance123 | 财务 |
| 13800001111 | driver123 | 司机 |

---

## 8. 待办 / 下一步

- [ ] 完成 HTTPS（Certbot 或腾讯云 SSL）
- [ ] 配置 `pm2 startup` 开机自启（若未完成）
- [ ] 微信公众号：菜单跳转 + 域名验证文件（见 WECHAT-INTEGRATION.md）
- [ ] （可选）微信 OAuth 一键登录 — 需新功能开发
- [ ] （可选）数据库 / uploads 定时备份 cron
- [ ] （可选）修复 `middleware` → `proxy` 的 Next.js 16 弃用警告

---

## 9. 文档索引

| 文件 | 内容 |
|------|------|
| [DEVELOPMENT-JOURNAL.md](./DEVELOPMENT-JOURNAL.md) | 本文：全过程记录 |
| [DEPLOY-TENCENT.md](./DEPLOY-TENCENT.md) | 部署清单与更新流程 |
| [MULTI-TENANT-PLAN.md](./MULTI-TENANT-PLAN.md) | 多租户改造计划 |
| [WECHAT-INTEGRATION.md](./WECHAT-INTEGRATION.md) | 微信公众号对接指南 |
| [nginx/truck-charge.conf.example](./nginx/truck-charge.conf.example) | 生产 Nginx 配置示例 |
| [../PROGRESS.md](../PROGRESS.md) | 功能进展摘要 |

---

## 10. 修订记录

| 日期 | 内容 |
|------|------|
| 2026-06-20 | V1.0 核心功能完成 |
| 2026-06-21 | 多租户 SaaS 改造 |
| 2026-06-22 | 腾讯云生产部署上线；修复 uploads Nginx；绑定子域名 truck.hddjxzl.com |
| 2026-06-22 | 创建本开发日志，汇总踩坑与后续迭代说明 |
