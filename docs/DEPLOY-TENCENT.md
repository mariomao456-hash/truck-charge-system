# 腾讯云部署清单

> 适用项目：`truck-charge-system`（新能源重卡充电记账 · 多租户 SaaS）  
> 目标读者：第一次部署的开发者/运维  
> 最后更新：2026-06-22

---

## 1. 部署方式说明（先看这个）

### 推荐方案

| 项目 | 选择 |
|------|------|
| 云产品 | **轻量应用服务器** 或 **云服务器 CVM** |
| 系统 | **Ubuntu 22.04 LTS** |
| 配置 | 2 核 CPU / 2GB 内存 / 40GB 硬盘（起步够用） |
| 运行方式 | Node.js + PM2 + Nginx |
| 数据库 | 当前版本：**SQLite**（文件 `prisma/dev.db`） |

### 不推荐

- **Vercel / 腾讯云 Serverless**：本项目使用 SQLite 本地文件 + `public/uploads/` 图片目录，需要**持久化硬盘**，不适合无状态 Serverless。
- 在服务器上跑 `npm run dev`：仅用于本地开发，生产必须用 `npm run build` + `npm run start`。

### 必须持久化的数据

| 路径 | 内容 |
|------|------|
| `prisma/dev.db` | 全部业务数据（公司、用户、充电记录等） |
| `public/uploads/` | 司机上传的充电凭证图片 |

**更新代码时千万不要删除或覆盖这两个目录/文件。**

---

## 2. 部署前准备清单

### 2.1 腾讯云侧

- [ ] 已购买轻量/CVM（Ubuntu 22.04）
- [ ] 已记录**公网 IP**
- [ ] 安全组已放行：**22**（SSH）、**80**（HTTP）、**443**（HTTPS）
- [ ] （建议）已购买域名并完成备案（国内服务器访问域名需要备案）
- [ ] （建议）已在腾讯云申请免费 SSL 证书

### 2.2 代码与仓库

- [ ] 代码已推送到 Git 仓库（Gitee / GitHub / 腾讯云 Coding 均可）
- [ ] 服务器能 `git clone` 拉取代码（或准备好 zip 上传方案）

### 2.3 本地自测

- [ ] 本地 `npm run build` 能通过
- [ ] 核心流程已测：登录、充电上报、审核、导出

---

## 3. 服务器首次初始化

SSH 登录服务器（Windows PowerShell 示例）：

```powershell
ssh ubuntu@你的公网IP
```

### 3.1 安装基础软件

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl nginx
```

### 3.2 安装 Node.js 20

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # 应显示 v20.x
npm -v
```

### 3.3 安装 PM2

```bash
sudo npm install -g pm2
```

---

## 4. 首次部署步骤（逐项打勾）

### 4.1 拉取代码

```bash
sudo mkdir -p /var/www
sudo chown -R $USER:$USER /var/www
cd /var/www

git clone <你的仓库地址> truck-charge-system
cd truck-charge-system
```

> 若无 Git：在本地打包项目（**排除 `node_modules` 和 `.next`**），上传到 `/var/www/truck-charge-system` 后解压。

### 4.2 配置环境变量

```bash
nano .env
```

写入（按实际修改）：

```env
DATABASE_URL="file:./prisma/dev.db"
NODE_ENV=production
```

保存：`Ctrl+O` 回车，`Ctrl+X` 退出。

### 4.3 安装依赖并构建

```bash
npm install
npx prisma migrate deploy
npm run build
```

说明：

| 命令 | 作用 |
|------|------|
| `npm install` | 安装依赖 |
| `npx prisma migrate deploy` | **生产环境**应用数据库结构（安全，不删数据） |
| `npm run build` | 编译 Next.js 生产包 |

### 4.4 创建上传目录

```bash
mkdir -p public/uploads
chmod 755 public/uploads
```

### 4.5 用 PM2 启动

```bash
pm2 start npm --name truck-charge -- start
pm2 save
pm2 startup
# 按提示复制并执行 pm2 startup 输出的 sudo 命令
```

验证：

```bash
pm2 status
curl http://127.0.0.1:3000
```

### 4.6 配置 Nginx 反向代理

> **完整示例**（含 `/uploads/` 与域名 `truck.hddjxzl.com`）：[`docs/nginx/truck-charge.conf.example`](./nginx/truck-charge.conf.example)  
> **踩坑记录**：[`docs/DEVELOPMENT-JOURNAL.md`](./DEVELOPMENT-JOURNAL.md) §5

```bash
sudo nano /etc/nginx/sites-available/truck-charge
```

写入（把域名换成你的；**`location /uploads/` 只能有一段**）：

```nginx
server {
    listen 80;
    server_name truck.hddjxzl.com 203.195.202.157;

    client_max_body_size 20M;

    location /uploads/ {
        alias /var/www/truck-charge-system/public/uploads/;
        expires 7d;
        add_header Cache-Control "public";
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

> **为什么需要 `/uploads/`？** Next.js 16 生产环境对运行时写入 `public/uploads/` 的图片可能返回 404，必须由 Nginx 直接读磁盘。

启用并重载：

```bash
sudo ln -sf /etc/nginx/sites-available/truck-charge /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

验证图片：

```bash
curl -I http://127.0.0.1/uploads/<某个已存在文件名>.jpg
# 期望 HTTP/1.1 200 OK
```

浏览器访问：`http://你的域名` 或 `http://公网IP`

### 4.7 配置 HTTPS（建议）

在腾讯云控制台为域名申请免费 SSL 证书，下载 Nginx 版本，按控制台说明配置 443 端口；或使用 Certbot：

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d 你的域名
```

---

## 5. 生产环境首次创建超管（重要）

**生产环境禁止执行 `npm run db:seed`**（会清空并写入测试数据）。

首次上线、数据库为空时，需要创建**平台超级管理员**：

### 方式 A：脚本（推荐）

```bash
npx tsx scripts/create-super-admin.ts superadmin <强密码至少6位>
```

重置已有超管密码：

```bash
npx tsx scripts/reset-super-admin.ts superadmin <新密码>
```

### 方式 B：开发机 seed 后拷贝数据库（仅适合内测）

仅限内部测试，**不要用于正式客户数据**：

1. 本地 `npm run db:seed`
2. 把 `prisma/dev.db` 上传到服务器
3. **立即修改所有默认密码**

### 上线后的账号体系

| 角色 | 谁创建 | 入口 |
|------|--------|------|
| 超级管理员 | 部署时一次性创建 | `/platform` |
| 公司管理员 | 超管在平台开通 | `/platform` |
| 财务 | 公司管理员 | `/finance-users` |
| 司机 | 公司管理员 | `/drivers` |

---

## 6. 日常更新代码流程（最常用）

每次你在本地改完代码、测试通过后：

### 6.1 本地

```bash
git add .
git commit -m "说明本次改了什么"
git push
```

### 6.2 服务器

```bash
cd /var/www/truck-charge-system

# ① 备份数据库（强烈建议，每次更新前执行）
cp prisma/dev.db "prisma/dev.db.bak.$(date +%Y%m%d-%H%M)"

# ② 拉代码
git pull

# ③ 安装依赖（package.json 有变化时需要）
npm install

# ④ 若本次更新改了 prisma/schema 或有新迁移目录
npx prisma migrate deploy

# ⑤ 重新构建
npm run build

# ⑥ 重启
pm2 restart truck-charge

# ⑦ 看日志确认无报错
pm2 logs truck-charge --lines 30
```

### 6.3 如何判断要不要跑数据库迁移？

| 情况 | 要不要 `migrate deploy` |
|------|-------------------------|
| 只改页面、样式、接口逻辑 | 不需要 |
| 改了 `prisma/schema.prisma` | **需要** |
| 仓库里 `prisma/migrations/` 多了新文件夹 | **需要** |

### 6.4 无 Git 时的更新

1. 本地打包（排除 `node_modules`、`.next`）
2. 上传到服务器解压覆盖
3. **保留**服务器上的 `prisma/dev.db` 和 `public/uploads/`
4. 执行 `npm install` → `npm run build` → `pm2 restart truck-charge`

---

## 7. 备份策略

### 7.1 每日备份（建议 cron）

```bash
crontab -e
```

添加（每天凌晨 3 点）：

```cron
0 3 * * * cp /var/www/truck-charge-system/prisma/dev.db /var/www/backups/dev.db.$(date +\%Y\%m\%d) && tar -czf /var/www/backups/uploads.$(date +\%Y\%m\%d).tar.gz -C /var/www/truck-charge-system/public uploads
```

先创建目录：

```bash
mkdir -p /var/www/backups
```

### 7.2 恢复数据库

```bash
cd /var/www/truck-charge-system
pm2 stop truck-charge
cp /var/www/backups/dev.db.20260621 prisma/dev.db
pm2 start truck-charge
```

---

## 8. 生产环境禁止事项

| 禁止 | 原因 |
|------|------|
| `npm run db:seed` | 会清空业务数据并写入测试账号 |
| `npx prisma migrate dev` | 仅开发用，生产用 `migrate deploy` |
| `npm run dev` 对外服务 | 性能差、不安全 |
| 覆盖/删除 `prisma/dev.db` | 丢全部数据 |
| 覆盖/删除 `public/uploads/` | 丢全部凭证图片 |
| 使用 seed 默认密码上线 | 安全风险 |

---

## 9. 常用运维命令

```bash
pm2 status                    # 查看运行状态
pm2 logs truck-charge         # 实时日志
pm2 restart truck-charge      # 重启应用
pm2 stop truck-charge         # 停止
sudo systemctl status nginx   # Nginx 状态
sudo nginx -t                 # 检查 Nginx 配置
df -h                         # 磁盘空间（SQLite 和 uploads 会持续增长）
```

---

## 10. 故障排查

| 现象 | 可能原因 | 处理 |
|------|----------|------|
| 502 Bad Gateway | Node 没起来 | `pm2 status` / `pm2 logs` |
| 登录后立刻退出 | Cookie/HTTPS 问题 | 确认 Nginx 转发头、全站 HTTPS |
| build 报 EACCES / Permission denied | 解压后目录缺 x 权限 | `find … -type d -exec chmod 755 {} \;`，**不要**对 node_modules 全量 chmod 644 |
| `next: Permission denied` | node_modules/.bin 不可执行 | `npm install && chmod +x node_modules/.bin/*` |
| 上传成功但预览裂图 / uploads 404 | Next 未提供运行时静态文件 | Nginx 增加 `location /uploads/` alias（见 §4.6） |
| `duplicate location "/uploads/"` | Nginx 配置重复 | 用 `tee` 整文件覆盖，只保留一段 uploads |
| 浏览器打不开、curl 正常 | 防火墙未放行 80/443 | 腾讯云控制台 → 防火墙 |
| 超管密码不对 | 账号已存在未更新 | `npx tsx scripts/reset-super-admin.ts superadmin <新密码>` |
| 上传图片失败 | uploads 无写权限 | `chmod 755 public/uploads` |
| 更新后页面报错 | build 失败 | 重新 `npm run build` 看报错 |
| 数据库报错 | 未跑迁移 | `npx prisma migrate deploy` |
| 数据没了 | 误跑 seed 或覆盖 db | 从备份恢复 |

更多细节见 [`DEVELOPMENT-JOURNAL.md`](./DEVELOPMENT-JOURNAL.md) §5。

---

## 11. 防火墙与安全建议

- [ ] 仅开放 22 / 80 / 443，**不要**对公网开放 3000 端口
- [ ] SSH 建议改密钥登录，禁用 root 密码登录
- [ ] 超管、管理员使用强密码
- [ ] 定期 `apt upgrade` 系统补丁
- [ ] 腾讯云控制台开启快照备份（整机快照）

---

## 12. 一键更新脚本（可选）

在服务器创建 `/var/www/truck-charge-system/scripts/deploy-update.sh`：

```bash
#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/truck-charge-system"
cd "$APP_DIR"

echo "==> 备份数据库"
cp prisma/dev.db "prisma/dev.db.bak.$(date +%Y%m%d-%H%M)"

echo "==> 拉取代码"
git pull

echo "==> 安装依赖"
npm install

echo "==> 数据库迁移"
npx prisma migrate deploy

echo "==> 构建"
npm run build

echo "==> 重启"
pm2 restart truck-charge

echo "==> 完成"
pm2 status
```

赋予执行权限：

```bash
chmod +x scripts/deploy-update.sh
```

以后更新只需：

```bash
./scripts/deploy-update.sh
```

---

## 13. 长期演进建议

当公司数量、并发明显增长时，建议：

1. SQLite 迁移到 **腾讯云 PostgreSQL**（或自建 PG）
2. 图片迁到 **腾讯云 COS** 对象存储
3. 使用负载均衡 + 多实例（需先解决 SQLite 单点问题）

当前阶段（中小规模多租户）单机 VPS + SQLite 足够。

---

## 14. 部署完成验收清单

- [ ] 能通过域名 HTTPS 访问登录页 `/login`
- [ ] 超管能登录并进入 `/platform`
- [ ] 能创建公司与公司管理员
- [ ] 公司管理员能创建财务、司机、车辆
- [ ] 司机能上报充电并上传图片
- [ ] 财务能审核、导出 Excel
- [ ] 更新代码后 `pm2 restart` 正常
- [ ] 已配置数据库与 uploads 备份

---

## 相关文档

- 多租户说明：`docs/MULTI-TENANT-PLAN.md`
- 本地开发：`npm run dev` → http://localhost:3000
