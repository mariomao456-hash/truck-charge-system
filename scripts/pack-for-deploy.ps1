# 在 Windows 本地打包项目，用于上传到腾讯云（不含 node_modules / .next）
$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$outputZip = Join-Path $projectRoot "truck-charge-deploy-$timestamp.zip"

$tempDir = Join-Path $env:TEMP "truck-charge-pack-$timestamp"
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

Write-Host "正在复制项目文件..."

robocopy $projectRoot $tempDir /MIR /XD node_modules .next .git /XF *.zip /NFL /NDL /NJH /NJS | Out-Null

Write-Host "正在压缩..."
Compress-Archive -Path "$tempDir\*" -DestinationPath $outputZip -Force

Remove-Item -Recurse -Force $tempDir

Write-Host ""
Write-Host "Done: $outputZip"
Write-Host "Upload zip to server /home/ubuntu/ then unzip to /var/www/truck-charge-system"
