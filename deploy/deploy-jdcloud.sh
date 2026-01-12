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
# 上传部署包（优化版：并行压缩 + 快速传输）
# ===============================
START_TIME=$(date +%s)

echo "📦 Packaging deployment files..."
PACK_START=$(date +%s)

# 检查是否有并行压缩工具（pigz），如果有则使用，否则使用快速压缩
if command -v pigz >/dev/null 2>&1; then
  echo "⚡ Using parallel compression (pigz)..."
  tar -cf - \
    --exclude='node_modules/.cache' \
    --exclude='*.map' \
    --exclude='.next/cache' \
    --exclude='node_modules/.bin/*.cmd' \
    --exclude='node_modules/.bin/*.ps1' \
    --exclude='**/__pycache__' \
    --exclude='**/.DS_Store' \
    --exclude='**/Thumbs.db' \
    .next/standalone \
    .next/static \
    public \
    package.json \
    node_modules/.bin 2>/dev/null | pigz -p $(nproc 2>/dev/null || echo 4) > deploy.tar.gz
else
  echo "📦 Using fast compression (gzip -1)..."
  # 使用快速压缩级别（-1），速度优先
  tar -czf deploy.tar.gz \
    --exclude='node_modules/.cache' \
    --exclude='*.map' \
    --exclude='.next/cache' \
    --exclude='node_modules/.bin/*.cmd' \
    --exclude='node_modules/.bin/*.ps1' \
    --exclude='**/__pycache__' \
    --exclude='**/.DS_Store' \
    --exclude='**/Thumbs.db' \
    --use-compress-program='gzip -1' \
    .next/standalone \
    .next/static \
    public \
    package.json \
    node_modules/.bin 2>/dev/null || tar -czf deploy.tar.gz \
    --exclude='node_modules/.cache' \
    --exclude='*.map' \
    --exclude='.next/cache' \
    .next/standalone \
    .next/static \
    public \
    package.json \
    node_modules/.bin
fi

PACK_END=$(date +%s)
PACK_TIME=$((PACK_END - PACK_START))

FILE_SIZE=$(stat -f%z deploy.tar.gz 2>/dev/null || stat -c%s deploy.tar.gz 2>/dev/null || echo "0")
FILE_SIZE_MB=$((FILE_SIZE / 1024 / 1024))
echo "📊 Package size: ${FILE_SIZE_MB}MB (packaged in ${PACK_TIME}s)"

echo "⚡ Uploading deployment package..."
UPLOAD_START=$(date +%s)

# 使用 rsync 替代 scp（支持断点续传和更好的进度显示）
# 对于单个文件，rsync 和 scp 速度相近，但 rsync 有更好的错误处理
rsync -av --progress --partial \
  -e "ssh -p $JD_CLOUD_PORT -i ~/.ssh/id_rsa \
      -o StrictHostKeyChecking=no \
      -o Compression=no \
      -o ServerAliveInterval=60 \
      -o ServerAliveCountMax=3 \
      -o TCPKeepAlive=yes \
      -o BatchMode=yes \
      -o ConnectTimeout=30" \
  deploy.tar.gz "$JD_CLOUD_USER@$JD_CLOUD_HOST:/tmp/deploy.tar.gz"

UPLOAD_END=$(date +%s)
UPLOAD_TIME=$((UPLOAD_END - UPLOAD_START))
echo "⏱️  Upload completed in ${UPLOAD_TIME}s"

# 清理本地打包文件
rm -f deploy.tar.gz

# ===============================
# 远程部署
# ===============================
ssh -p "$JD_CLOUD_PORT" -i ~/.ssh/id_rsa "$JD_CLOUD_USER@$JD_CLOUD_HOST" << EOF
set -e

echo "===== Init Node.js environment (root + nvm) ====="

# ---- 强制指定 root 环境 ----
export HOME=/root
export NVM_DIR="/root/.nvm"

if [ ! -s "\$NVM_DIR/nvm.sh" ]; then
  echo "❌ nvm not found at \$NVM_DIR"
  exit 1
fi

# 加载 nvm
. "\$NVM_DIR/nvm.sh"

# 使用指定 Node 版本（不存在则安装）
NODE_VERSION=22
nvm use \$NODE_VERSION || nvm install \$NODE_VERSION

echo "Node path: \$(which node)"
echo "Node version: \$(node -v)"
echo "NPM version: \$(npm -v)"

DEPLOY_ROOT="$JD_CLOUD_DEPLOY_PATH"
RELEASE_ID=$(date +%Y%m%d-%H%M%S)
RELEASE="\$DEPLOY_ROOT/releases/\$RELEASE_ID"
CURRENT="\$DEPLOY_ROOT/current"

echo "===== Extracting deployment package ====="
mkdir -p "\$DEPLOY_ROOT/releases"
mkdir -p "\$RELEASE"

# 备份旧版本中运行时上传的头像（如果存在）
OLD_AVATARS_DIR=""
if [ -L "\$CURRENT" ] && [ -d "\$CURRENT/.next/standalone/public/avatars" ]; then
  OLD_AVATARS_DIR="\$CURRENT/.next/standalone/public/avatars"
  AVATAR_COUNT=\$(find "\$OLD_AVATARS_DIR" -type f 2>/dev/null | wc -l)
  if [ "\$AVATAR_COUNT" -gt 0 ]; then
    echo "📸 Found \$AVATAR_COUNT avatar files in old release, backing up..."
    mkdir -p /tmp/avatars-backup
    cp -r "\$OLD_AVATARS_DIR" /tmp/avatars-backup/ 2>/dev/null || true
    echo "✅ Avatars backed up"
  fi
fi

# 检查是否有并行解压工具（pigz），如果有则使用
if command -v unpigz >/dev/null 2>&1; then
  echo "⚡ Using parallel decompression..."
  unpigz -c /tmp/deploy.tar.gz | tar -xf - -C "\$RELEASE"
else
  # 使用标准解压
  tar -xzf /tmp/deploy.tar.gz -C "\$RELEASE"
fi

rm -f /tmp/deploy.tar.gz

echo "===== Restoring runtime uploaded avatars ====="
# 恢复运行时上传的头像到新 release
if [ -d "/tmp/avatars-backup/avatars" ]; then
  NEW_AVATARS_DIR="\$RELEASE/.next/standalone/public/avatars"
  mkdir -p "\$NEW_AVATARS_DIR"
  if [ -n "\$(ls -A /tmp/avatars-backup/avatars 2>/dev/null)" ]; then
    echo "📸 Restoring avatars to new release..."
    cp -r /tmp/avatars-backup/avatars/* "\$NEW_AVATARS_DIR/" 2>/dev/null || true
    RESTORED_COUNT=\$(find "\$NEW_AVATARS_DIR" -type f 2>/dev/null | wc -l)
    echo "✅ Restored \$RESTORED_COUNT avatar files"
  fi
  rm -rf /tmp/avatars-backup
fi

echo "===== Switch release ====="

if [ -L "\$CURRENT" ]; then
  rm -f "\$CURRENT"
fi

ln -s "\$RELEASE" "\$CURRENT"

cd "\$CURRENT"

# ===============================
# 整理 standalone 模式的目录结构
# ===============================
if [ -d ".next/standalone" ]; then
  echo "Setting up standalone directory structure..."
  
  # 确保 .next 目录存在
  mkdir -p .next/standalone/.next
  
  # 复制静态文件（如果存在且目标不存在或需要更新）
  if [ -d ".next/static" ]; then
    echo "Copying .next/static to standalone directory..."
    # 如果目标已存在，先删除再复制，确保是最新的
    if [ -d ".next/standalone/.next/static" ]; then
      rm -rf .next/standalone/.next/static
    fi
    cp -r .next/static .next/standalone/.next/static
    echo "✅ Static files copied successfully"
  else
    echo "⚠️  Warning: .next/static not found"
  fi
  
  # 复制 public 目录
  if [ -d "public" ]; then
    if [ -d ".next/standalone/public" ]; then
      rm -rf .next/standalone/public
    fi
    echo "Copying public directory to standalone..."
    cp -r public .next/standalone/public
    echo "✅ Public directory copied successfully"
  else
    echo "⚠️  Warning: public directory not found"
  fi
  
  # 验证目录结构
  echo "Verifying directory structure..."
  if [ -d ".next/standalone/.next/static" ]; then
    echo "✅ .next/standalone/.next/static exists"
    ls -la .next/standalone/.next/static/ | head -3
  else
    echo "❌ .next/standalone/.next/static missing!"
  fi
  
  if [ -d ".next/standalone/public" ]; then
    echo "✅ .next/standalone/public exists"
  else
    echo "⚠️  .next/standalone/public missing"
  fi
fi

# ===============================
# 写入环境变量
# ===============================
echo "Setting up environment variables..."
cat > .env.local << ENVEOF
NEXT_PUBLIC_DEEPSEEK_API_KEY=${NEXT_PUBLIC_DEEPSEEK_API_KEY}
NEXT_PUBLIC_BASE_URL=${NEXT_PUBLIC_BASE_URL}
DATABASE_URL=${DATABASE_URL}
CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
ENVEOF

# 如果使用 standalone 模式，也在 standalone 目录创建 .env.local
if [ -d ".next/standalone" ]; then
  echo "Creating .env.local in standalone directory..."
  cat > .next/standalone/.env.local << ENVEOF
NODE_ENV=$NODE_ENV
PORT=$APP_PORT
HOSTNAME=0.0.0.0
NEXT_PUBLIC_DEEPSEEK_API_KEY=${NEXT_PUBLIC_DEEPSEEK_API_KEY}
NEXT_PUBLIC_BASE_URL=${NEXT_PUBLIC_BASE_URL}
DATABASE_URL=${DATABASE_URL}
CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
ENVEOF
  
  cd .next/standalone
fi

# ===============================
# PM2 启动
# ===============================
echo "Restarting application..."

# 安装 PM2（如不存在）
if ! command -v pm2 >/dev/null 2>&1; then
  echo "PM2 not found, installing..."
  npm install -g pm2
fi

pm2 stop "gpt-app-$ENV" 2>/dev/null || true
pm2 delete "gpt-app-$ENV" 2>/dev/null || true

# 等待进程完全停止
sleep 2

# 获取当前工作目录的绝对路径（避免变量展开问题）
STANDALONE_DIR=\$(pwd)
echo "Standalone directory: \$STANDALONE_DIR"

# 创建 PM2 ecosystem 文件，直接传递环境变量
cat > ecosystem.config.js << PM2EOF
module.exports = {
  apps: [{
    name: "gpt-app-$ENV",
    script: "server.js",
    cwd: "\$STANDALONE_DIR",
    env: {
      NODE_ENV: "$NODE_ENV",
      PORT: $APP_PORT,
      HOSTNAME: "0.0.0.0",
      NEXT_PUBLIC_DEEPSEEK_API_KEY: "${NEXT_PUBLIC_DEEPSEEK_API_KEY}",
      NEXT_PUBLIC_BASE_URL: "${NEXT_PUBLIC_BASE_URL}",
      DATABASE_URL: "${DATABASE_URL}",
      CLERK_SECRET_KEY: "${CLERK_SECRET_KEY}",
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}"
    }
  }]
}
PM2EOF

pm2 start ecosystem.config.js
pm2 save
pm2 list

# 显示环境变量确认（隐藏敏感信息）
echo "Environment variables configured:"
echo "  - NODE_ENV: $NODE_ENV"
echo "  - NEXT_PUBLIC_DEEPSEEK_API_KEY: \${NEXT_PUBLIC_DEEPSEEK_API_KEY:+***}"
echo "  - CLERK_SECRET_KEY: \${CLERK_SECRET_KEY:+***}"
echo "  - DATABASE_URL: \${DATABASE_URL:+***}"

# 显示 PM2 日志的最后几行以便调试
echo "Recent PM2 logs:"
pm2 logs "gpt-app-$ENV" --lines 10 --nostream 2>/dev/null || echo "No logs available yet"

echo "✅ Deployment completed successfully"
EOF

END_TIME=$(date +%s)
TOTAL_TIME=$((END_TIME - START_TIME))
echo "⏱️  Total deployment time: ${TOTAL_TIME}s"
echo "🎉 Done!"