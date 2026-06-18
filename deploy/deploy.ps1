# LexBharat One-Click Deploy to Hostinger VPS
# Run from project root: powershell -ExecutionPolicy Bypass -File deploy\deploy.ps1

$VPS_IP   = "187.77.118.173"
$VPS_USER = "root"
$VPS_HOST = "${VPS_USER}@${VPS_IP}"
$APP_DIR  = "/var/www/lexbharat"
$PROJECT  = Split-Path -Parent $PSScriptRoot

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  LexBharat - Deploy to Hostinger VPS" -ForegroundColor Cyan
Write-Host "  VPS: $VPS_HOST | Domain: lexbharat.com" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Create directories on VPS
Write-Host "[1/5] Creating app directories on VPS..." -ForegroundColor Green
ssh -o StrictHostKeyChecking=no -o BatchMode=yes $VPS_HOST "mkdir -p ${APP_DIR}/deploy ${APP_DIR}/models ${APP_DIR}/routes ${APP_DIR}/config ${APP_DIR}/middleware ${APP_DIR}/services ${APP_DIR}/seed"

# Step 2: Upload root files
Write-Host "[2/5] Uploading project files..." -ForegroundColor Green

$rootFiles = @("server.js","package.json","ecosystem.config.js","Index.html","live.html","live2.html","live_api.html","live_strict.html","script1.js","api.js","README.md","robots.txt","privacy.html","terms.html","cookie-policy.html","admin.html","admin.js")
foreach ($f in $rootFiles) {
    $src = Join-Path $PROJECT $f
    if (Test-Path $src) {
        Write-Host "  -> $f" -ForegroundColor Gray
        scp -q -o StrictHostKeyChecking=no -o BatchMode=yes $src "${VPS_HOST}:${APP_DIR}/$f"
    }
}

# Upload subdirectories
$dirs = @("config","routes","models","middleware","services","seed","deploy")
foreach ($d in $dirs) {
    $src = Join-Path $PROJECT $d
    if (Test-Path $src) {
        Write-Host "  -> $d/" -ForegroundColor Gray
        scp -q -o StrictHostKeyChecking=no -o BatchMode=yes -r $src "${VPS_HOST}:${APP_DIR}/"
    }
}

# Step 3: Upload production .env
Write-Host "[3/5] Uploading production .env..." -ForegroundColor Green
$envFile = Join-Path $PROJECT "deploy\.env.production"
ssh -o StrictHostKeyChecking=no -o BatchMode=yes $VPS_HOST "rm -f ${APP_DIR}/.env"
scp -q -o StrictHostKeyChecking=no -o BatchMode=yes $envFile "${VPS_HOST}:${APP_DIR}/.env"
Write-Host "  -> .env uploaded securely" -ForegroundColor Gray

# Step 4: Run setup script on VPS
Write-Host "[4/5] Running VPS setup (takes 3-5 minutes)..." -ForegroundColor Green
Write-Host "  Installing: Node.js 20, MongoDB 7, PM2, Nginx, SSL..." -ForegroundColor Yellow
ssh -o StrictHostKeyChecking=no -o BatchMode=yes $VPS_HOST "chmod +x ${APP_DIR}/deploy/setup-vps.sh; bash ${APP_DIR}/deploy/setup-vps.sh"

# Step 5: Verify
Write-Host ""
Write-Host "[5/5] Verifying deployment..." -ForegroundColor Green
Start-Sleep -Seconds 5

$urls = @(
    "https://lexbharat.com/api/health",
    "http://187.77.118.173/api/health"
)

$verified = $false
foreach ($url in $urls) {
    try {
        $r = Invoke-RestMethod -Uri $url -TimeoutSec 10
        Write-Host "  OK: $url -> status=$($r.status)" -ForegroundColor Green
        $verified = $true
        break
    } catch {
        Write-Host "  Not yet reachable: $url" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
if ($verified) {
    Write-Host "  Deployment SUCCESSFUL!" -ForegroundColor Green
} else {
    Write-Host "  Files uploaded. DNS may still be propagating." -ForegroundColor Yellow
    Write-Host "  Try: https://lexbharat.com/api/health in 5 min" -ForegroundColor Yellow
}
Write-Host ""
Write-Host "  Live URL: https://lexbharat.com" -ForegroundColor Cyan
Write-Host "  Health:   https://lexbharat.com/api/health" -ForegroundColor Cyan
Write-Host "  AI:       https://lexbharat.com/api/ai/health" -ForegroundColor Cyan
Write-Host "  SSH:      ssh root@187.77.118.173" -ForegroundColor Cyan
Write-Host "  Logs:     pm2 logs lexbharat" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
