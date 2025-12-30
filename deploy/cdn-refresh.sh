#!/bin/bash
set -e

# 根据环境变量设置 CDN 域名
if [ "$ENV" = "prod" ]; then
  CDN_DOMAIN="${ALIYUN_CDN_DOMAIN_PROD}"
else
  CDN_DOMAIN="${ALIYUN_CDN_DOMAIN_TEST}"
fi

echo "Refreshing CDN cache for domain: $CDN_DOMAIN"

# 使用阿里云 CLI 刷新 CDN 缓存
# 需要先安装阿里云 CLI: pip install aliyun-python-sdk-cdn
# 或者使用 API 调用

# 方法1: 使用阿里云 CLI (如果已安装)
if command -v aliyun &> /dev/null; then
  aliyun cdn RefreshObjectCaches \
    --ObjectPath "https://${CDN_DOMAIN}/*" \
    --ObjectType "File"
  echo "CDN cache refresh initiated via CLI"
else
  # 方法2: 使用 API 调用 (需要安装 curl 和 jq)
  TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
  NONCE=$(openssl rand -hex 16)
  
  # 构建签名（简化版，实际需要使用阿里云 SDK 或完整签名算法）
  echo "Note: CDN refresh requires Aliyun CLI or API call with proper signature"
  echo "Please configure CDN refresh manually or install aliyun-cli"
  
  # 或者使用 Python 脚本调用阿里云 SDK
  python3 << EOF
import sys
import json
from aliyunsdkcore.client import AcsClient
from aliyunsdkcore.request import CommonRequest

client = AcsClient(
    '${ALIYUN_ACCESS_KEY_ID}',
    '${ALIYUN_ACCESS_KEY_SECRET}',
    'cn-hangzhou'  # 根据实际情况修改区域
)

request = CommonRequest()
request.set_accept_format('json')
request.set_domain('cdn.aliyuncs.com')
request.set_method('POST')
request.set_version('2018-05-10')
request.set_action_name('RefreshObjectCaches')

request.add_query_param('ObjectPath', 'https://${CDN_DOMAIN}/*')
request.add_query_param('ObjectType', 'File')

response = client.do_action_with_exception(request)
print(response.decode('utf-8'))
EOF
fi

echo "CDN cache refresh completed!"