#!/bin/bash
set -e

# 根据环境变量设置服务器配置
# 注意：这些变量从 GitHub Actions 工作流传递过来
if [ "$ENV" = "prod" ]; then
  # 生产环境：直接使用工作流传递的变量（不带 _PROD 后缀）
  JD_CLOUD_HOST="${JD_CLOUD_HOST}"
  JD_CLOUD_USER="${JD_CLOUD_USER}"
  JD_CLOUD_PORT="${JD_CLOUD_PORT:-22}"
  JD_CLOUD_DEPLOY_PATH="${JD_CLOUD_DEPLOY_PATH}"
  APP_PORT="${JD_CLOUD_APP_PORT:-0818}"
else
  # 测试环境：直接使用工作流传递的变量
  JD_CLOUD_HOST="${JD_CLOUD_HOST}"
  JD_CLOUD_USER="${JD_CLOUD_USER}"
  JD_CLOUD_PORT="${JD_CLOUD_PORT:-22}"
  JD_CLOUD_DEPLOY_PATH="${JD_CLOUD_DEPLOY_PATH}"
  APP_PORT="${JD_CLOUD_APP_PORT:-3000}"
fi

# 验证必要的环境变量
if [ -z "$JD_CLOUD_HOST" ] || [ -z "$JD_CLOUD_USER" ] || [ -z "$JD_CLOUD_DEPLOY_PATH" ]; then
  echo "Error: Missing required environment variables"
  echo "JD_CLOUD_HOST: ${JD_CLOUD_HOST:-not set}"
  echo "JD_CLOUD_USER: ${JD_CLOUD_USER:-not set}"
  echo "JD_CLOUD_DEPLOY_PATH: ${JD_CLOUD_DEPLOY_PATH:-not set}"
  exit 1
fi

echo "Deploying to JD Cloud Server: $JD_CLOUD_USER@$JD_CLOUD_HOST:$JD_CLOUD_PORT"
echo "Deploy path: $JD_CLOUD_DEPLOY_PATH"
echo "App port: $APP_PORT"

# 上传部署包到服务器
echo "Uploading deployment package..."
scp -P $JD_CLOUD_PORT -i ~/.ssh/id_rsa deploy.tar.gz $JD_CLOUD_USER@$JD_CLOUD_HOST:/tmp/

# 在服务器上执行部署
echo "Executing deployment on server..."
ssh -p $JD_CLOUD_PORT -i ~/.ssh/id_rsa $JD_CLOUD_USER@$JD_CLOUD_HOST << 'EOF'
  set -e
  
  # 加载环境变量（确保 Node.js 和 PM2 可用）
  source ~/.bashrc 2>/dev/null || source ~/.bash_profile 2>/dev/null || true
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
  
  # 创建部署目录
  mkdir -p $JD_CLOUD_DEPLOY_PATH
  
  # 备份当前版本（如果存在）
  if [ -d "$JD_CLOUD_DEPLOY_PATH/current" ]; then
    echo "Backing up current version..."
    mv $JD_CLOUD_DEPLOY_PATH/current $JD_CLOUD_DEPLOY_PATH/backup-$(date +%Y%m%d-%H%M%S)
  fi
  
  # 解压新版本
  echo "Extracting new version..."
  cd $JD_CLOUD_DEPLOY_PATH
  mkdir -p current
  tar -xzf /tmp/deploy.tar.gz -C current/
  rm /tmp/deploy.tar.gz
  
  # 设置环境变量
  echo "Setting up environment variables..."
  cd current
  cat > .env.local << ENVEOF
NEXT_PUBLIC_DEEPSEEK_API_KEY=${NEXT_PUBLIC_DEEPSEEK_API_KEY}
NEXT_PUBLIC_BASE_URL=${NEXT_PUBLIC_BASE_URL}
DATABASE_URL=${DATABASE_URL}
CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
ENVEOF
  
  # 重启应用（使用 PM2 或其他进程管理器）
  echo "Restarting application..."
  
  # 验证 Node.js 和 PM2
  if ! command -v node &> /dev/null; then
    echo "Error: Node.js not found"
    exit 1
  fi
  
  echo "Node.js version: $(node --version)"
  
  if command -v pm2 &> /dev/null; then
    pm2 stop gpt-app-$ENV 2>/dev/null || true
    pm2 delete gpt-app-$ENV 2>/dev/null || true
    
    # Standalone 模式的正确启动方式
    if [ -d ".next/standalone" ]; then
      echo "Starting standalone build..."
      cd .next/standalone
      
      # 验证 server.js 是否存在
      if [ ! -f "server.js" ]; then
        echo "Error: server.js not found in .next/standalone"
        ls -la
        exit 1
      fi
      
      # 使用 PM2 启动，绑定所有网络接口
      PORT=$APP_PORT HOSTNAME=0.0.0.0 pm2 start node --name "gpt-app-$ENV" -- server.js
    else
      echo "Standard build, using npm start..."
      cd $JD_CLOUD_DEPLOY_PATH/current
      PORT=$APP_PORT HOSTNAME=0.0.0.0 pm2 start npm --name "gpt-app-$ENV" -- start
    fi
    
    pm2 save
    pm2 list
    echo "Application started. Check logs with: pm2 logs gpt-app-$ENV"
  else
    echo "PM2 not found, attempting to install..."
    # 尝试安装 PM2
    if command -v npm &> /dev/null; then
      npm install -g pm2
      # 重新尝试启动
      if [ -d ".next/standalone" ]; then
        cd $JD_CLOUD_DEPLOY_PATH/current/.next/standalone
        PORT=$APP_PORT HOSTNAME=0.0.0.0 pm2 start node --name "gpt-app-$ENV" -- server.js
        pm2 save
        pm2 list
      fi
    else
      echo "Error: npm not found, cannot install PM2"
      echo "Please install PM2 manually: npm install -g pm2"
      exit 1
    fi
  fi
  
  echo "Deployment completed!"
EOF

echo "Deployment to JD Cloud Server completed!"