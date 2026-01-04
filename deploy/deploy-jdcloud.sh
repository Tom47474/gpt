#!/bin/bash
set -e

# ===============================
# 环境区分
# ===============================
if [ "$ENV" = "prod" ]; then
  JD_CLOUD_HOST="${JD_CLOUD_HOST}"
  JD_CLOUD_USER="${JD_CLOUD_USER}"
  JD_CLOUD_PORT="${JD_CLOUD_PORT:-22}"
  JD_CLOUD_DEPLOY_PATH="${JD_CLOUD_DEPLOY_PATH}"
  APP_PORT="${JD_CLOUD_APP_PORT:-818}"
  NODE_ENV="production"
else
  JD_CLOUD_HOST="${JD_CLOUD_HOST}"
  JD_CLOUD_USER="${JD_CLOUD_USER}"
  JD_CLOUD_PORT="${JD_CLOUD_PORT:-22}"
  JD_CLOUD_DEPLOY_PATH="${JD_CLOUD_DEPLOY_PATH}"
  APP_PORT="${JD_CLOUD_APP_PORT:-3000}"
  NODE_ENV="test"
fi

# ===============================
# 校验变量
# ===============================
if [ -z "$JD_CLOUD_HOST" ] || [ -z "$JD_CLOUD_USER" ] || [ -z "$JD_CLOUD_DEPLOY_PATH" ]; then
  echo "❌ Missing required environment variables"
  exit 1
fi

echo "Deploying to: $JD_CLOUD_USER@$JD_CLOUD_HOST:$JD_CLOUD_PORT"
echo "Deploy path: $JD_CLOUD_DEPLOY_PATH"
echo "App port: $APP_PORT"
echo "Node environment: $NODE_ENV"

# ===============================
# 定义图片文件扩展名
# ===============================
IMAGE_EXTENSIONS=("png" "svg" "jpg" "jpeg" "gif" "webp" "ico" "webmanifest")

# ===============================
# 构建 rsync 的 include/exclude 参数
# ===============================
INCLUDE_IMAGES=""
EXCLUDE_IMAGES=""

for ext in "${IMAGE_EXTENSIONS[@]}"; do
  INCLUDE_IMAGES+="--include=\"*.${ext}\" --include=\"*.${ext^^}\" "
  EXCLUDE_IMAGES+="--exclude=\"*.${ext}\" --exclude=\"*.${ext^^}\" "
done

# ===============================
# 增量同步文件到服务器
# ===============================
echo "Checking and syncing files..."

# 定义源目录
SOURCE_DIR="."
REMOTE_DIR="$JD_CLOUD_DEPLOY_PATH/temp-sync"

# 创建排除文件列表（提高性能）
EXCLUDE_FILE=$(mktemp)
cat > "$EXCLUDE_FILE" << 'EXCLUDEEOF'
.git/
node_modules/
.next/
.env*
deploy.tar.gz
*.log
*.tmp
.DS_Store
Thumbs.db
.vscode/
.idea/
*.swp
*.swo
*~
backup-*/
drizzle/
.github/
deploy/
*.map
.cache/
dist/
build/
EXCLUDEEOF

# 1. 先同步图片文件（使用 --size-only 只比较大小）
echo "Syncing image files (size-only comparison)..."
rsync -avz --size-only \
  -e "ssh -p $JD_CLOUD_PORT -i ~/.ssh/id_rsa -o StrictHostKeyChecking=no" \
  --include="*/" \
  $INCLUDE_IMAGES \
  --exclude="*" \
  --exclude-from="$EXCLUDE_FILE" \
  --info=progress2 \
  "$SOURCE_DIR/" "$JD_CLOUD_USER@$JD_CLOUD_HOST:$REMOTE_DIR/"

# 2. 再同步其他文件（使用默认的内容比较，但排除图片）
echo "Syncing other files (content comparison)..."
rsync -avz \
  -e "ssh -p $JD_CLOUD_PORT -i ~/.ssh/id_rsa -o StrictHostKeyChecking=no" \
  --exclude-from="$EXCLUDE_FILE" \
  $EXCLUDE_IMAGES \
  --info=progress2 \
  "$SOURCE_DIR/" "$JD_CLOUD_USER@$JD_CLOUD_HOST:$REMOTE_DIR/"

# 清理临时文件
rm -f "$EXCLUDE_FILE"

# ===============================
# 远程执行部署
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

# 使用指定 Node 版本（不存在则安装，但只检查一次）
NODE_VERSION=22
if ! nvm use \$NODE_VERSION 2>/dev/null; then
  echo "Installing Node.js \$NODE_VERSION..."
  nvm install \$NODE_VERSION
  nvm use \$NODE_VERSION
fi

echo "Node version: \$(node -v)"

# ===============================
# 部署目录
# ===============================
mkdir -p "$JD_CLOUD_DEPLOY_PATH"
cd "$JD_CLOUD_DEPLOY_PATH"

# 备份旧版本
if [ -d "current" ]; then
  echo "Backing up current version..."
  mv current "backup-\$(date +%Y%m%d-%H%M%S)"
fi

# 移动同步的文件到 current 目录
echo "Moving synced files to current directory..."
mkdir -p current
if [ -d "$REMOTE_DIR" ]; then
  mv "$REMOTE_DIR"/* current/ 2>/dev/null || true
  mv "$REMOTE_DIR"/.* current/ 2>/dev/null || true
  rmdir "$REMOTE_DIR" 2>/dev/null || true
fi

cd current

# ===============================
# 跳过安装依赖和构建（因为已经在 CI 中完成）
# ===============================
# 如果项目已经在 CI 中构建，则不需要在服务器上再次构建
# 如果必须安装依赖，可以使用缓存优化
# if [ -f "package.json" ] && [ ! -d "node_modules" ]; then
#   echo "Installing dependencies..."
#   npm ci --production --prefer-offline --no-audit
# fi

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

# 在 current 目录创建 .env.local（用于调试）
cat > .env.local << ENVEOF
NEXT_PUBLIC_DEEPSEEK_API_KEY=${NEXT_PUBLIC_DEEPSEEK_API_KEY}
NEXT_PUBLIC_BASE_URL=${NEXT_PUBLIC_BASE_URL}
DATABASE_URL=${DATABASE_URL}
CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
USE_HTTPS=false
ENVEOF

# 如果使用 standalone 模式，也在 standalone 目录创建 .env.local
if [ -d ".next/standalone" ]; then
  echo "Creating .env.local in standalone directory..."
  cat > .next/standalone/.env.local << ENVEOF
NEXT_PUBLIC_DEEPSEEK_API_KEY=${NEXT_PUBLIC_DEEPSEEK_API_KEY}
NEXT_PUBLIC_BASE_URL=${NEXT_PUBLIC_BASE_URL}
DATABASE_URL=${DATABASE_URL}
CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
USE_HTTPS=false
ENVEOF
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

# Next.js standalone 优先
if [ -d ".next/standalone" ]; then
  echo "Starting Next.js standalone build..."
  
  cd .next/standalone

  if [ ! -f "server.js" ]; then
    echo "❌ server.js not found"
    exit 1
  fi

  # 创建 PM2 ecosystem 文件，直接传递环境变量
  cat > ecosystem.config.js << PM2EOF
module.exports = {
  apps: [{
    name: "gpt-app-$ENV",
    script: "server.js",
    cwd: "$JD_CLOUD_DEPLOY_PATH/current/.next/standalone",
    env: {
      NODE_ENV: "$NODE_ENV",
      PORT: $APP_PORT,
      HOSTNAME: "0.0.0.0",
      NEXT_PUBLIC_DEEPSEEK_API_KEY: "${NEXT_PUBLIC_DEEPSEEK_API_KEY}",
      NEXT_PUBLIC_BASE_URL: "${NEXT_PUBLIC_BASE_URL}",
      DATABASE_URL: "${DATABASE_URL}",
      CLERK_SECRET_KEY: "${CLERK_SECRET_KEY}",
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}",
      USE_HTTPS: "false"
    }
  }]
}
PM2EOF

  pm2 start ecosystem.config.js
else
  echo "Starting standard Next.js build..."
  cd "$JD_CLOUD_DEPLOY_PATH/current"
  
  # 创建 PM2 ecosystem 文件
  cat > ecosystem.config.js << PM2EOF
module.exports = {
  apps: [{
    name: "gpt-app-$ENV",
    script: "npm",
    args: "start",
    cwd: "$JD_CLOUD_DEPLOY_PATH/current",
    env: {
      NODE_ENV: "$NODE_ENV",
      PORT: $APP_PORT,
      HOSTNAME: "0.0.0.0",
      NEXT_PUBLIC_DEEPSEEK_API_KEY: "${NEXT_PUBLIC_DEEPSEEK_API_KEY}",
      NEXT_PUBLIC_BASE_URL: "${NEXT_PUBLIC_BASE_URL}",
      DATABASE_URL: "${DATABASE_URL}",
      CLERK_SECRET_KEY: "${CLERK_SECRET_KEY}",
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}",
      USE_HTTPS: "false"
    }
  }]
}
PM2EOF

  pm2 start ecosystem.config.js
fi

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

echo "🎉 Deployment to JD Cloud Server completed!"