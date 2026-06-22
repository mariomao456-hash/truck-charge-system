#!/usr/bin/env bash
# One-time: connect production server to GitHub (run on server as ubuntu)
# Repo: git@github.com:mariomao456-hash/truck-charge-system.git
set -euo pipefail

APP_DIR="/var/www/truck-charge-system"
KEY_FILE="$HOME/.ssh/github_truck_charge"
REPO_SSH="git@github.com:mariomao456-hash/truck-charge-system.git"

echo "==> Step 1: Backup production data"
mkdir -p "$HOME/backups"
if [[ -f "$APP_DIR/prisma/dev.db" ]]; then
  cp "$APP_DIR/prisma/dev.db" "$HOME/backups/dev.db.$(date +%Y%m%d-%H%M)"
fi
if [[ -f "$APP_DIR/.env" ]]; then
  cp "$APP_DIR/.env" "$HOME/backups/.env.$(date +%Y%m%d-%H%M)"
fi
if [[ -d "$APP_DIR/public/uploads" ]]; then
  tar -czf "$HOME/backups/uploads.$(date +%Y%m%d-%H%M).tar.gz" -C "$APP_DIR/public" uploads
fi
echo "Backups saved under $HOME/backups/"

echo ""
echo "==> Step 2: Generate SSH key for GitHub (skip if $KEY_FILE already exists)"
if [[ ! -f "$KEY_FILE" ]]; then
  mkdir -p "$HOME/.ssh"
  chmod 700 "$HOME/.ssh"
  ssh-keygen -t ed25519 -C "truck-charge-server" -f "$KEY_FILE" -N ""
  echo ""
  echo "========== COPY THIS PUBLIC KEY TO GITHUB =========="
  cat "${KEY_FILE}.pub"
  echo "===================================================="
  echo "Open: https://github.com/settings/keys -> New SSH key"
  echo "Then press Enter here after saving the key on GitHub..."
  read -r _
else
  echo "Key already exists: ${KEY_FILE}.pub"
fi

echo ""
echo "==> Step 3: Configure SSH for GitHub"
SSH_CONFIG="$HOME/.ssh/config"
if ! grep -q "Host github.com" "$SSH_CONFIG" 2>/dev/null; then
  cat >> "$SSH_CONFIG" << EOF

Host github.com
  HostName github.com
  User git
  IdentityFile ${KEY_FILE}
  IdentitiesOnly yes
EOF
  chmod 600 "$SSH_CONFIG"
fi

echo "Testing GitHub SSH (type 'yes' if asked)..."
ssh -T git@github.com || true

echo ""
echo "==> Step 4: Connect app directory to GitHub"
cd "$APP_DIR"

if [[ ! -d .git ]]; then
  git init
  git branch -M master
fi

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REPO_SSH"
else
  git remote add origin "$REPO_SSH"
fi

git fetch origin
git checkout -B master origin/master

echo ""
echo "==> Step 5: Restore .env if missing"
if [[ ! -f .env ]] && ls "$HOME/backups"/.env.* >/dev/null 2>&1; then
  cp "$(ls -t "$HOME/backups"/.env.* | head -1)" .env
  echo "Restored .env from backup"
fi

echo ""
echo "==> Step 6: Install, build, restart"
npm install
chmod +x node_modules/.bin/* 2>/dev/null || true
npx prisma migrate deploy
npm run build
pm2 restart truck-charge || pm2 start npm --name truck-charge --cwd "$APP_DIR" -- start
pm2 save

echo ""
echo "==> Done. Verify:"
pm2 status
curl -I http://127.0.0.1/login | head -5
echo "Open https://truck.hddjxzl.com/login in browser"
