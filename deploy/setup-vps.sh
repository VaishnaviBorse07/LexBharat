#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════
#  LexBharat VPS Setup Script
#  Ubuntu 24.04 LTS — Hostinger KVM2
#  Run as root: bash setup-vps.sh
# ═══════════════════════════════════════════════════════════════════════
set -e

DOMAIN="lexbharat.com"
APP_DIR="/var/www/lexbharat"
NODE_VERSION="20"

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║   🏛  LexBharat VPS Setup — Ubuntu 24.04 LTS        ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""

# ── 1. System Update ─────────────────────────────────────────────────
echo "▶ [1/9] Updating system packages..."
apt-get update -qq && apt-get upgrade -y -qq
apt-get install -y -qq curl wget gnupg2 software-properties-common \
  apt-transport-https ca-certificates ufw nginx certbot \
  python3-certbot-nginx git unzip

# ── 2. Node.js 20 LTS ────────────────────────────────────────────────
echo "▶ [2/9] Installing Node.js ${NODE_VERSION} LTS..."
curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash - > /dev/null 2>&1
apt-get install -y -qq nodejs
echo "   Node: $(node -v) | npm: $(npm -v)"

# ── 3. MongoDB 7.0 Community ─────────────────────────────────────────
echo "▶ [3/9] Installing MongoDB 7.0..."
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | \
  gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] \
  https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | \
  tee /etc/apt/sources.list.d/mongodb-org-7.0.list > /dev/null
apt-get update -qq
apt-get install -y -qq mongodb-org
systemctl enable --now mongod
echo "   MongoDB: $(mongod --version | head -1)"

# ── 4. PM2 Process Manager ───────────────────────────────────────────
echo "▶ [4/9] Installing PM2..."
npm install -g pm2 --silent
pm2 startup systemd -u root --hp /root > /dev/null 2>&1

# ── 5. App Directory & Permissions ───────────────────────────────────
echo "▶ [5/9] Setting up app directory..."
mkdir -p $APP_DIR
cd $APP_DIR

# ── 6. Install npm dependencies ──────────────────────────────────────
echo "▶ [6/9] Installing npm dependencies..."
npm install --production --silent

# ── 7. Seed Database ─────────────────────────────────────────────────
echo "▶ [7/9] Seeding database..."
node seed/seed.js --all || echo "   (Seed skipped — data may already exist)"

# ── 8. Start with PM2 ────────────────────────────────────────────────
echo "▶ [8/9] Starting LexBharat with PM2..."
pm2 delete lexbharat 2>/dev/null || true
pm2 start ecosystem.config.js
pm2 save
echo "   App status:"
pm2 list

# ── 9. Nginx + SSL ───────────────────────────────────────────────────
echo "▶ [9/9] Configuring Nginx..."
cp /var/www/lexbharat/deploy/nginx-lexbharat.conf /etc/nginx/sites-available/lexbharat
ln -sf /etc/nginx/sites-available/lexbharat /etc/nginx/sites-enabled/lexbharat
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# UFW Firewall
echo "   Configuring firewall..."
ufw --force enable
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw deny 27017    # Block MongoDB from internet
ufw deny 5000     # Block Node port from internet (Nginx proxies it)

# SSL Certificate
echo "   Obtaining SSL certificate for ${DOMAIN}..."
certbot --nginx -d ${DOMAIN} -d www.${DOMAIN} \
  --non-interactive --agree-tos --email admin@${DOMAIN} \
  --redirect 2>&1 | tail -5

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║   ✅  LexBharat is LIVE!                             ║"
echo "╠══════════════════════════════════════════════════════╣"
echo "║   🌐  https://${DOMAIN}                    ║"
echo "║   🔍  https://${DOMAIN}/api/health         ║"
echo "║   🤖  https://${DOMAIN}/api/ai/health      ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""
