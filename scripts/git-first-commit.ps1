# Initialize git repo (if needed) and commit project documentation + scripts.
# Requires Git for Windows: https://git-scm.com/download/win

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

$git = Get-Command git -ErrorAction SilentlyContinue
if (-not $git) {
    Write-Host "Git not found. Install from https://git-scm.com/download/win then re-run this script."
    exit 1
}

if (-not (Test-Path ".git")) {
    Write-Host "Initializing git repository..."
    git init
}

Write-Host "Staging files..."
git add AGENTS.md README.md PROGRESS.md .gitignore .env.production.example
git add docs/ scripts/
git add app/ components/ lib/ prisma/ public/ generated/ 2>$null
git add package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs
git add eslint.config.mjs middleware.ts prisma.config.ts 2>$null

# Skip secrets and local artifacts (also covered by .gitignore)
git reset HEAD .env 2>$null
git reset HEAD prisma/dev.db 2>$null
git reset HEAD public/uploads/ 2>$null

$status = git status --porcelain
if (-not $status) {
    Write-Host "Nothing to commit."
    exit 0
}

git status --short

$message = @"
docs: add development journal and production deployment records

Document full build/deploy history, Tencent Cloud ops, WeChat plan,
nginx uploads fix, and reset-super-admin script for future iterations.
"@

git commit -m $message

Write-Host ""
Write-Host "Commit done:"
git log -1 --oneline
Write-Host ""
Write-Host "To push to remote: git remote add origin <url> && git push -u origin main"
