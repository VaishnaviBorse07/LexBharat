# LexBharat Quick Deploy — uploads changed files and restarts PM2
$VPS_HOST = 'root@187.77.118.173'
$APP_DIR  = '/var/www/lexbharat'

Write-Host '== Uploading changed files to VPS ==' -ForegroundColor Cyan

$rootFiles = @(
  'server.js','package.json','Index.html',
  'live.html','live2.html','live_api.html','live_strict.html',
  'script1.js','robots.txt','admin.html','admin.js',
  'privacy.html','terms.html','cookie-policy.html'
)

foreach ($f in $rootFiles) {
  if (Test-Path $f) {
    Write-Host "  -> $f" -ForegroundColor Gray
    scp -o StrictHostKeyChecking=no -o BatchMode=yes $f "${VPS_HOST}:${APP_DIR}/$f"
  }
}

Write-Host ''
Write-Host '== Uploading updated routes + services ==' -ForegroundColor Cyan
scp -o StrictHostKeyChecking=no -o BatchMode=yes -r routes "${VPS_HOST}:${APP_DIR}/"
scp -o StrictHostKeyChecking=no -o BatchMode=yes -r services "${VPS_HOST}:${APP_DIR}/"

Write-Host ''
Write-Host '== Restarting PM2 ==' -ForegroundColor Cyan
ssh -o StrictHostKeyChecking=no -o BatchMode=yes $VPS_HOST "pm2 restart lexbharat --update-env && pm2 save"

Write-Host ''
Write-Host '== Verifying health endpoint ==' -ForegroundColor Cyan
Start-Sleep -Seconds 4

try {
  $r = Invoke-RestMethod -Uri 'https://lexbharat.com/api/health' -TimeoutSec 10
  Write-Host "  OK: status=$($r.status) env=$($r.environment)" -ForegroundColor Green
} catch {
  try {
    $r2 = Invoke-RestMethod -Uri 'http://187.77.118.173/api/health' -TimeoutSec 10
    Write-Host "  OK via IP: status=$($r2.status)" -ForegroundColor Green
  } catch {
    Write-Host "  Health check failed. Server may still be starting." -ForegroundColor Yellow
  }
}

Write-Host ''
Write-Host 'Deploy complete!' -ForegroundColor Green
Write-Host "  Live:   https://lexbharat.com" -ForegroundColor Cyan
Write-Host "  Health: https://lexbharat.com/api/health" -ForegroundColor Cyan
Write-Host "  Logs:   ssh root@187.77.118.173 'pm2 logs lexbharat'" -ForegroundColor Cyan
