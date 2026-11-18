#!/usr/bin/env bash
# ============================================================
# 本地一键部署：构建镜像 → 传输到服务器 → 远程重启
# 无需镜像仓库（GitHub Actions 方案的替代，国内服务器友好）
#
# 用法:
#   ./scripts/deploy.sh root@1.2.3.4            # 默认装到 /opt/workbench
#   ./scripts/deploy.sh root@1.2.3.4 /srv/app   # 指定安装目录
#
# 首次部署前请阅读 docs/deploy.md（服务器初始化 + .env 配置）
# ============================================================
set -euo pipefail

SERVER="${1:?用法: ./scripts/deploy.sh user@server-host [安装目录]}"
APP_DIR="${2:-/opt/workbench}"
STAGE="/tmp/wb-deploy-$$"

echo "==> [1/4] 本地构建镜像 ..."
docker compose build

echo "==> [2/4] 传输镜像到 $SERVER（压缩流式传输，无需镜像仓库）..."
docker save workbench-backend:latest workbench-frontend:latest | gzip | ssh "$SERVER" "gunzip | docker load"

echo "==> [3/4] 同步配置文件 ..."
ssh "$SERVER" "mkdir -p '$STAGE'"
scp -q docker-compose.yml docker-compose.prod.yml Caddyfile .env.example "$SERVER:$STAGE/"

echo "==> [4/4] 服务器上启动 ..."
ssh "$SERVER" bash -s "$APP_DIR" "$STAGE" <<'REMOTE'
set -euo pipefail
APP_DIR="$1"
STAGE="$2"

mkdir -p "$APP_DIR"
mv -f "$STAGE/docker-compose.yml" "$STAGE/docker-compose.prod.yml" "$STAGE/Caddyfile" "$APP_DIR/"

if [ ! -f "$APP_DIR/.env" ]; then
  cp "$STAGE/.env.example" "$APP_DIR/.env"
  rm -rf "$STAGE"
  echo "⚠️  已生成 $APP_DIR/.env —— 请在服务器上编辑它（密码/JWT_SECRET/DOMAIN），然后重新执行本脚本完成启动"
  exit 1
fi
rm -rf "$STAGE"

cd "$APP_DIR"
# 只拉公共镜像（db/caddy）；backend/frontend 镜像已通过 docker load 加载
docker compose -f docker-compose.yml -f docker-compose.prod.yml pull db caddy
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --remove-orphans
docker image prune -f

sleep 8
curl -fsS http://127.0.0.1:8000/api/health && echo " ← 后端健康 ✔"
echo "✅ 部署完成：https://你的域名 （首次启动 Caddy 会自动申请证书，约等 1-2 分钟）"
REMOTE
