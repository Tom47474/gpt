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
else
  JD_CLOUD_HOST="${JD_CLOUD_HOST}"
  JD_CLOUD_USER="${JD_CLOUD_USER}"
  JD_CLOUD_PORT="${JD_CLOUD_PORT:-22}"
  JD_CLOUD_DEPLOY_PATH="${JD_CLOUD_DEPLOY_PATH}"
  APP_PORT="${JD_CLOUD_APP_PORT:-3000}"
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

# ===============================
# 上传部署包
# ===============================
echo "Uploading deployment package..."
rsync -avz --progress -e "ssh -p $JD_CLOUD_PORT -i ~/.ssh/id_rsa -o StrictHostKeyChecking=no" \
  deploy.tar.gz "$JD_CLOUD_USER@$JD_CLOUD_HOST:/tmp/deploy.tar.gz"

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

# 使用指定 Node 版本（不存在则安装）
NODE_VERSION=22
nvm use \$NODE_VERSION || nvm install \$NODE_VERSION

echo "Node path: \$(which node)"
echo "Node version: \$(node -v)"
echo "NPM version: \$(npm -v)"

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

# 解压新版本
echo "Extracting new version..."
mkdir current
tar -xzf /tmp/deploy.tar.gz -C current
rm -f /tmp/deploy.tar.gz

cd current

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
  
  # 确保 .next/static 在正确位置
  if [ -d ".next/static" ] && [ ! -d ".next/standalone/.next" ]; then
    mkdir -p .next/standalone/.next
    cp -r .next/static .next/standalone/.next/static
  fi
  
  # 确保 public 目录在正确位置
  if [ -d "public" ] && [ ! -d ".next/standalone/public" ]; then
    cp -r public .next/standalone/public
  fi
  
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
      NODE_ENV: "$([ "$ENV" = "prod" ] && echo "production" || echo "test")",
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
      NODE_ENV: "production",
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
fi

pm2 save
pm2 list

# 显示环境变量确认（隐藏敏感信息）
echo "Environment variables configured:"
echo "  - NEXT_PUBLIC_DEEPSEEK_API_KEY: \${NEXT_PUBLIC_DEEPSEEK_API_KEY:+***}"
echo "  - CLERK_SECRET_KEY: \${CLERK_SECRET_KEY:+***}"
echo "  - DATABASE_URL: \${DATABASE_URL:+***}"

echo "✅ Deployment completed successfully"