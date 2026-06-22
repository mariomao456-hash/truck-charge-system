#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

echo "==> 备份数据库"
mkdir -p prisma/backups
cp prisma/dev.db "prisma/backups/dev.db.$(date +%Y%m%d-%H%M)"

echo "==> 拉取代码"
git fetch origin
git branch --set-upstream-to=origin/master master 2>/dev/null || true
git pull origin master

echo "==> 安装依赖"
npm install

echo "==> 数据库迁移"
npx prisma migrate deploy

echo "==> 构建"
npm run build

echo "==> 重启应用"
pm2 restart truck-charge

echo "==> 完成"
pm2 status
