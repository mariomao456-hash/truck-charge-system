#!/usr/bin/env bash
# Run once on server when git pull fails (no upstream). Safe to re-run.
set -euo pipefail
cd /var/www/truck-charge-system

echo "==> Fix git upstream and pull"
git fetch origin
git branch --set-upstream-to=origin/master master 2>/dev/null || true
git pull origin master

echo "==> Backup database"
mkdir -p prisma/backups
cp prisma/dev.db "prisma/backups/dev.db.$(date +%Y%m%d-%H%M)"

echo "==> Install and build"
npm install
chmod +x node_modules/.bin/* 2>/dev/null || true
chmod +x node_modules/@prisma/engines/* 2>/dev/null || true
npx prisma migrate deploy
npm run build

echo "==> Restart"
pm2 restart truck-charge
pm2 status

if grep -q "测试账号" app/login/page.tsx 2>/dev/null; then
  echo "WARNING: login page still has demo accounts block"
else
  echo "OK: demo test accounts removed from login page"
fi
