#!/bin/bash
set -e

# ===============================
# 环境区分
# ===============================
if [ "$ENV" = "prod" ]; then
  APP_PORT="${JD_CLOUD_APP_PORT:-818}"
  NODE_ENV="production"
else
  APP_PORT="${JD_CLOUD_APP_PORT:-3000}"
  NODE_ENV="test"
fi

JD_CLOUD_HOST="${JD_CLOUD_HOST}"
JD_CLOUD_USER="${JD_CLOUD_USER}"
JD_CLOUD_PORT="${JD_CLOUD_PORT:-22}"
JD_CLOUD_DEPLOY_PATH="${JD_CLOUD_DEPLOY_PATH}"

# ===============================
# 校验变量
# ===============================
if [ -z "$JD_CLOUD_HOST" ] || [ -z "$JD_CLOUD_USER" ] || [ -z "$JD_CLOUD_DEPLOY_PATH" ]; then
  echo "❌ Missing required environment variables"
  exit 1
fi

echo "🚀 Deploy target:"
echo "  - Host: $JD_CLOUD_USER@$JD_CLOUD_HOST:$JD_CLOUD_PORT"
echo "  - Path: $JD_CLOUD_DEPLOY_PATH"
echo "  - Port: $APP_PORT"
echo "  - Env : $NODE_ENV"

# ===============================
# 上传部署包（使用 tar.gz + scp，最快）
# ===============================
echo "📦 Packaging deployment files..."

# 创建临时打包目录
TEMP_DIR=$(mktemp -d)
trap "rm -rf $TEMP_DIR" EXIT

# 打包部署文件
tar -czf "$TEMP_DIR/deploy.tar.gz" \
  --exclude='node_modules/.cache' \
  --exclude='*.map' \
  .next/standalone \
  .next/static \
  public \
  package.json \
  node_modules/.bin 2>/dev/null || true

FILE_SIZE=$(stat -f%z "$TEMP_DIR/deploy.tar.gz" 2>/dev/null || stat -c%s "$TEMP_DIR/deploy.tar.gz" 2>/dev/null || echo "0")
FILE_SIZE_MB=$((FILE_SIZE / 1024 / 1024))
echo "📊 Package size: ${FILE_SIZE_MB}MB"

echo "⚡ Uploading deployment package (scp)..."

# 使用 scp 上传（对单个文件最快）
scp -P "$JD_CLOUD_PORT" \
    -i ~/.ssh/id_rsa \
    -o StrictHostKeyChecking=no \
    -o Compression=no \
    -o ServerAliveInterval=60 \
    -o ServerAliveCountMax=3 \
    -o TCPKeepAlive=yes \
    -o BatchMode=yes \
    -o ConnectTimeout=30 \
    "$TEMP_DIR/deploy.tar.gz" "$JD_CLOUD_USER@$JD_CLOUD_HOST:/tmp/deploy.tar.gz"

# ===============================
# 远程部署
# ===============================
ssh -p "$JD_CLOUD_PORT" -i ~/.ssh/id_rsa "$JD_CLOUD_USER@$JD_CLOUD_HOST" << EOF
set -e

export HOME=/root
export NVM_DIR="/root/.nvm"

echo "===== Init Node.js ====="

if [ ! -s "\$NVM_DIR/nvm.sh" ]; then
  echo "❌ nvm not found"
  exit 1
fi

. "\$NVM_DIR/nvm.sh"

NODE_VERSION=22
nvm use \$NODE_VERSION || nvm install \$NODE_VERSION

DEPLOY_ROOT="$JD_CLOUD_DEPLOY_PATH"
RELEASE_ID=$(date +%Y%m%d-%H%M%S)
RELEASE="\$DEPLOY_ROOT/releases/\$RELEASE_ID"
CURRENT="\$DEPLOY_ROOT/current"

echo "===== Extracting deployment package ====="
mkdir -p "\$DEPLOY_ROOT/releases"
mkdir -p "\$RELEASE"
tar -xzf /tmp/deploy.tar.gz -C "\$RELEASE"
rm -f /tmp/deploy.tar.gz

echo "===== Switch release ====="

if [ -L "\$CURRENT" ]; then
  rm -f "\$CURRENT"
fi

ln -s "\$RELEASE" "\$CURRENT"

cd "\$CURRENT/.next/standalone"

# ===============================
# 写入环境变量
# ===============================
cat > .env.local << ENVEOF
NODE_ENV=$NODE_ENV
PORT=$APP_PORT
HOSTNAME=0.0.0.0
NEXT_PUBLIC_DEEPSEEK_API_KEY=${NEXT_PUBLIC_DEEPSEEK_API_KEY}
NEXT_PUBLIC_BASE_URL=${NEXT_PUBLIC_BASE_URL}
DATABASE_URL=${DATABASE_URL}
CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
ENVEOF

# ===============================
# PM2 启动
# ===============================
if ! command -v pm2 >/dev/null 2>&1; then
  npm install -g pm2
fi

pm2 stop "gpt-app-$ENV" 2>/dev/null || true
pm2 delete "gpt-app-$ENV" 2>/dev/null || true

cat > ecosystem.config.js << PM2EOF
module.exports = {
  apps: [{
    name: "gpt-app-$ENV",
    script: "server.js",
    cwd: "\$DEPLOY_ROOT/current/.next/standalone",
    env: {
      NODE_ENV: "$NODE_ENV",
      PORT: $APP_PORT,
      HOSTNAME: "0.0.0.0"
    }
  }]
}
PM2EOF

pm2 start ecosystem.config.js
pm2 save

echo "✅ Deployment success"
EOF

echo "🎉 Done!"