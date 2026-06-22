# 服务器连接 GitHub（一次性配置）

> 仓库：`git@github.com:mariomao456-hash/truck-charge-system.git`  
> 服务器：`ubuntu@203.195.202.157`  
> 目录：`/var/www/truck-charge-system`

---

## 已完成（Agent / 本地）

- [x] 本地代码已 push 到 GitHub（分支 `master`）
- [x] 脚本 `scripts/server-connect-github.sh` 已在仓库中

---

## 你需要在服务器上做的（分 2 部分）

### 部分 A：生成 SSH 密钥（SSH 登录服务器后执行）

**整段复制到腾讯云 OrcaTerm：**

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
ssh-keygen -t ed25519 -C "truck-charge-server" -f ~/.ssh/github_truck_charge -N ""
echo ""
echo "========== 复制下面整行到 GitHub =========="
cat ~/.ssh/github_truck_charge.pub
echo "==========================================="
```

---

### 部分 B：你必须手动做（GitHub 网页，约 2 分钟）

1. 打开：https://github.com/settings/keys  
2. 点击 **New SSH key**  
3. **Title** 填：`腾讯云服务器`  
4. **Key** 粘贴上面 `cat` 输出的**整行**（以 `ssh-ed25519` 开头）  
5. 点击 **Add SSH key**

---

### 部分 C：连接项目并拉代码（公钥加好后执行）

**整段复制：**

```bash
# SSH 配置
cat >> ~/.ssh/config << 'EOF'

Host github.com
  HostName github.com
  User git
  IdentityFile ~/.ssh/github_truck_charge
  IdentitiesOnly yes
EOF
chmod 600 ~/.ssh/config

# 测试（第一次输入 yes）
ssh -T git@github.com

# 备份生产数据
cd /var/www/truck-charge-system
mkdir -p ~/backups
cp prisma/dev.db ~/backups/dev.db.$(date +%Y%m%d-%H%M)
cp .env ~/backups/.env.$(date +%Y%m%d-%H%M)
tar -czf ~/backups/uploads.$(date +%Y%m%d-%H%M).tar.gz -C public uploads

# 绑定 GitHub
git init
git branch -M master
git remote add origin git@github.com:mariomao456-hash/truck-charge-system.git 2>/dev/null || git remote set-url origin git@github.com:mariomao456-hash/truck-charge-system.git
git fetch origin
git checkout -B master origin/master

# 确保 .env 还在
test -f .env || cp ~/backups/.env.* .env 2>/dev/null || cp .env.production.example .env

# 安装并重启
npm install
chmod +x node_modules/.bin/*
npx prisma migrate deploy
npm run build
pm2 restart truck-charge
pm2 status
```

若 `git remote add` 报「已存在」，忽略即可，继续后面命令。

---

## 以后每次更新网站（2 步）

**电脑：**

```powershell
cd C:\Users\Acer\truck-charge-system
git add .
git commit -m "说明改了什么"
git push
```

**服务器：**

```bash
cd /var/www/truck-charge-system
bash scripts/deploy-update.sh
```

---

## 验证

- 浏览器：https://truck.hddjxzl.com/login  
- 服务器：`pm2 status` 应为 **online**

---

## 常见问题

| 问题 | 处理 |
|------|------|
| `Permission denied (publickey)` | GitHub 公钥未加对，重做部分 B |
| `git checkout` 报冲突 | 保留 `.env`、`prisma/dev.db`，把冲突文件发 Agent |
| 网站 502 | `pm2 logs truck-charge --lines 30` |
