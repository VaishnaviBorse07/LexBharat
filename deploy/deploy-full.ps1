# ═══════════════════════════════════════════════════════════════════════
#  LexBharat - Full VPS Deploy (step-by-step with SSH password prompts)
#  Run in PowerShell from the project root:
#    powershell -ExecutionPolicy Bypass -File deploy\deploy-full.ps1
# ═══════════════════════════════════════════════════════════════════════

$VPS     = "root@187.77.118.173"
$APP_DIR = "/var/www/lexbharat"
$PROJECT = Split-Path -Parent $PSScriptRoot

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  LexBharat - Hostinger VPS Deployment" -ForegroundColor Cyan
Write-Host "  VPS: $VPS | Domain: lexbharat.com" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "You will be asked for the VPS root password a few times." -ForegroundColor Yellow
Write-Host "After deployment, SSH key auth will be set up for future deploys." -ForegroundColor Yellow
Write-Host ""
Read-Host "Press ENTER to start"

# ── Step 1: Copy SSH key to VPS ──────────────────────────────────────
Write-Host ""
Write-Host "[Step 1/6] Setting up SSH key authentication..." -ForegroundColor Green
Write-Host "  Enter VPS password when prompted:" -ForegroundColor Yellow

$pubKeyPath = "$env:USERPROFILE\.ssh\id_rsa.pub"
if (-not (Test-Path $pubKeyPath)) {
    Write-Host "  Generating SSH key..." -ForegroundColor Gray
    ssh-keygen -t rsa -b 4096 -f "$env:USERPROFILE\.ssh\id_rsa" -N '""' -C "lexbharat-deploy"
}

$pubKey = (Get-Content $pubKeyPath -Raw).Trim()
ssh $VPS "mkdir -p ~/.ssh && echo '$pubKey' >> ~/.ssh/authorized_keys && chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys && echo 'SSH key added successfully'"

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Could not connect to VPS. Check password and try again." -ForegroundColor Red
    exit 1
}
Write-Host "  SSH key auth configured! No more passwords needed." -ForegroundColor Green

# ── Step 2: Create directories on VPS ────────────────────────────────
Write-Host ""
Write-Host "[Step 2/6] Creating app directories..." -ForegroundColor Green
ssh $VPS "mkdir -p ${APP_DIR}/{deploy,models,routes,config,middleware,services,seed}"
Write-Host "  Done." -ForegroundColor Gray

# ── Step 3: Upload all project files ─────────────────────────────────
Write-Host ""
Write-Host "[Step 3/6] Uploading project files..." -ForegroundColor Green

# Root-level files
$rootFiles = @("server.js","package.json","package-lock.json","ecosystem.config.js","Index.html","api.js","script1.js","admin.html","admin.js","robots.txt","schema.json","schema.sql","README.md")
foreach ($f in $rootFiles) {
    $src = Join-Path $PROJECT $f
    if (Test-Path $src) {
        Write-Host "  -> $f" -ForegroundColor Gray
        scp -q "$src" "${VPS}:${APP_DIR}/$f"
    }
}

# Subdirectories
$dirs = @("config","routes","models","middleware","services","seed","deploy")
foreach ($d in $dirs) {
    $src = Join-Path $PROJECT $d
    if (Test-Path $src) {
        Write-Host "  -> $d/" -ForegroundColor Gray
        scp -q -r "$src" "${VPS}:${APP_DIR}/"
    }
}

# Production .env
Write-Host "  -> .env (production)" -ForegroundColor Gray
$envProd = Join-Path $PROJECT "deploy\.env.production"
scp -q "$envProd" "${VPS}:${APP_DIR}/.env"

Write-Host "  All files uploaded." -ForegroundColor Green

# ── Step 4: Install Node.js + MongoDB + PM2 on VPS ──────────────────
Write-Host ""
Write-Host "[Step 4/6] Installing server software (3-5 minutes)..." -ForegroundColor Green
Write-Host "  Installing: Node.js 20, MongoDB 7, PM2, Nginx..." -ForegroundColor Yellow

ssh $VPS @"
set -e

echo '>>> Updating system...'
apt-get update -qq
apt-get install -y -qq curl wget gnupg2 software-properties-common apt-transport-https ca-certificates ufw nginx certbot python3-certbot-nginx

echo '>>> Installing Node.js 20...'
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - > /dev/null 2>&1
    apt-get install -y -qq nodejs
fi
echo "   Node: \$(node -v) | npm: \$(npm -v)"

echo '>>> Installing MongoDB 7.0...'
if ! command -v mongod &> /dev/null; then
    curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg 2>/dev/null
    echo 'deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse' | tee /etc/apt/sources.list.d/mongodb-org-7.0.list > /dev/null
    apt-get update -qq
    apt-get install -y -qq mongodb-org
    systemctl enable --now mongod
fi
echo "   MongoDB: \$(mongod --version | head -1)"

echo '>>> Installing PM2...'
npm install -g pm2 --silent 2>/dev/null
pm2 startup systemd -u root --hp /root > /dev/null 2>&1 || true

echo '>>> All server software installed!'
"@

Write-Host "  Server software ready." -ForegroundColor Green

# ── Step 5: Install npm deps, seed DB, start app ─────────────────────
Write-Host ""
Write-Host "[Step 5/6] Setting up LexBharat app..." -ForegroundColor Green

ssh $VPS @"
set -e
cd ${APP_DIR}

echo '>>> Installing npm dependencies...'
npm install --production --silent 2>/dev/null

echo '>>> Seeding database...'
node seed/seed.js --all || echo '   (Seed skipped - data may already exist)'

echo '>>> Starting app with PM2...'
pm2 delete lexbharat 2>/dev/null || true
pm2 start ecosystem.config.js --env production
pm2 save
pm2 list
"@

Write-Host "  App running!" -ForegroundColor Green

# ── Step 6: Configure Nginx + SSL ────────────────────────────────────
Write-Host ""
Write-Host "[Step 6/6] Configuring Nginx + SSL..." -ForegroundColor Green

ssh $VPS @"
set -e

echo '>>> Setting up Nginx reverse proxy...'
cp ${APP_DIR}/deploy/nginx-lexbharat.conf /etc/nginx/sites-available/lexbharat
ln -sf /etc/nginx/sites-available/lexbharat /etc/nginx/sites-enabled/lexbharat
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo '>>> Configuring firewall...'
ufw --force enable
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw deny 27017 2>/dev/null || true
ufw deny 5000 2>/dev/null || true

echo '>>> Getting SSL certificate...'
certbot --nginx -d lexbharat.com -d www.lexbharat.com --non-interactive --agree-tos --email admin@lexbharat.com --redirect 2>&1 | tail -5 || echo '   SSL setup needs DNS propagation - try again later with: certbot --nginx -d lexbharat.com'

echo '>>> DONE!'
"@

# ── Verify ───────────────────────────────────────────────────────────
Write-Host ""
Write-Host "Verifying deployment..." -ForegroundColor Green
Start-Sleep -Seconds 5

$urls = @("https://lexbharat.com/api/health", "http://187.77.118.173/api/health")
$ok = $false
foreach ($u in $urls) {
    try {
        $r = Invoke-RestMethod -Uri $u -TimeoutSec 10
        Write-Host "  LIVE: $u -> $($r.status)" -ForegroundColor Green
        $ok = $true
        break
    } catch {
        Write-Host "  Not yet: $u" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
if ($ok) {
    Write-Host "  DEPLOYMENT SUCCESSFUL!" -ForegroundColor Green
} else {
    Write-Host "  Files deployed. DNS/SSL may still propagate." -ForegroundColor Yellow
}
Write-Host ""
Write-Host "  Website: https://lexbharat.com" -ForegroundColor White
Write-Host "  Health:  https://lexbharat.com/api/health" -ForegroundColor White
Write-Host "  AI:      https://lexbharat.com/api/ai/health" -ForegroundColor White
Write-Host "  SSH:     ssh root@187.77.118.173" -ForegroundColor White
Write-Host "  Logs:    ssh root@187.77.118.173 pm2 logs lexbharat" -ForegroundColor White
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""
