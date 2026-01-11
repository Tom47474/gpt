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
# 上传（极速：目录级 rsync）
# ===============================
echo "⚡ Uploading Next.js standalone artifacts (rsync incremental)..."

ssh -p "$JD_CLOUD_PORT" "$JD_CLOUD_USER@$JD_CLOUD_HOST" << EOF
mkdir -p $JD_CLOUD_DEPLOY_PATH/releases
EOF

RELEASE_ID=$(date +%Y%m%d-%H%M%S)

rsync -a --delete \
  --info=progress2 \
  -e "ssh -p $JD_CLOUD_PORT -o StrictHostKeyChecking=no" \
  .next/standalone \
  .next/static \
  public \
  "$JD_CLOUD_USER@$JD_CLOUD_HOST:$JD_CLOUD_DEPLOY_PATH/releases/$RELEASE_ID/"

# ===============================
# 远程部署
# ===============================
ssh -p "$JD_CLOUD_PORT" "$JD_CLOUD_USER@$JD_CLOUD_HOST" << EOF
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
RELEASE="$DEPLOY_ROOT/releases/$RELEASE_ID"
CURRENT="$DEPLOY_ROOT/current"

echo "===== Switch release ====="

if [ -L "\$CURRENT" ]; then
  rm -f "\$CURRENT"
fi

ln -s "\$RELEASE" "\$CURRENT"

cd "\$CURRENT/standalone"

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
AVATARS_UPLOAD_DIR=\$AVATARS_DIR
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
    cwd: "$DEPLOY_ROOT/current/standalone",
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
