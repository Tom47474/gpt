#!/bin/bash
set -e

# 根据环境变量设置 OSS bucket
if [ "$ENV" = "prod" ]; then
  OSS_BUCKET="${ALIYUN_OSS_BUCKET_PROD}"
  OSS_ENDPOINT="${ALIYUN_OSS_ENDPOINT_PROD}"
else
  OSS_BUCKET="${ALIYUN_OSS_BUCKET_TEST}"
  OSS_ENDPOINT="${ALIYUN_OSS_ENDPOINT_TEST}"
fi

echo "Deploying to OSS bucket: $OSS_BUCKET"

# 上传 .next 目录到 OSS
# 注意：如果使用静态导出，上传 out 目录；如果需要 API 路由，需要配合 ECS/函数计算
if [ -d ".next/standalone" ]; then
  echo "Uploading standalone build..."
  ossutil cp -r .next/standalone/ oss://$OSS_BUCKET/ \
    --update \
    --exclude "*.map" \
    --meta "Cache-Control:public, max-age=31536000, immutable"
fi

# 上传静态资源
if [ -d "public" ]; then
  echo "Uploading public assets..."
  ossutil cp -r public/ oss://$OSS_BUCKET/public/ \
    --update \
    --meta "Cache-Control:public, max-age=31536000, immutable"
fi

# 如果使用静态导出，上传 out 目录
if [ -d "out" ]; then
  echo "Uploading static export..."
  ossutil cp -r out/ oss://$OSS_BUCKET/ \
    --update \
    --exclude "*.map" \
    --meta "Cache-Control:public, max-age=31536000, immutable"
fi

echo "Deployment to OSS completed!"