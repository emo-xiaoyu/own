# 服务器部署指南

面向一台 **2 核 2G 云服务器 + 域名** 的完整部署方案。

## 资源需求

本套服务空闲内存约 400-500 MB（PG ~150M + 后端 ~120M + Caddy×2 ~50M），2c2g 足够。
关键约束：**不要在服务器上构建镜像**（前端构建峰值内存 1GB+，2G 机器会 OOM）——
两条部署路径都遵循「本地/CI 构建，服务器只加载」。

## 0. 前置检查

- [ ] 服务器已安装 Docker（含 compose 插件）：`curl -fsSL https://get.docker.com | sh`
- [ ] 域名 DNS 已解析 A 记录到服务器 IP
- [ ] **如果服务器在中国大陆**：域名需完成 ICP 备案后才能绑定 80/443 建站（香港/海外机器无需备案）。
      未备案期间可先用 `http://IP:3000` 调试（本地开发 compose 直接跑），备案下来再切生产配置

## 1. 服务器初始化（一次性）

```bash
# 2G swap 兜底（防止突发内存压力）
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab

# 防火墙：只开 SSH / HTTP / HTTPS
ufw allow 22 && ufw allow 80 && ufw allow 443 && ufw enable
```

## 2. 服务器上准备 .env（一次性）

```bash
mkdir -p /opt/workbench && cd /opt/workbench
# 从本地把 .env.example 传上去后改名 .env，或直接粘贴编辑
vim .env
```

必须修改的项：

```bash
ADMIN_PASSWORD=强密码
JWT_SECRET=$(openssl rand -hex 32)   # 在服务器上执行这条生成随机值
DOMAIN=example.com                    # 你的域名（Caddy 自动申请 HTTPS 证书）
```

## 3. 选择部署路径（二选一）

### 路径 A：本地一键部署（推荐，国内服务器最顺、不依赖任何仓库）

在**本机**项目根目录执行：

```bash
./scripts/deploy.sh root@你的服务器IP
# 首次会提示去服务器编辑 .env，编辑好后再次执行即完成部署
```

原理：本地 `docker compose build` → `docker save | ssh docker load` 直传镜像 →
服务器 `compose up -d`。每次更新代码后重复执行即可，约 1-2 分钟。

### 路径 B：GitHub Actions 全自动 CI/CD（推送代码即部署）

1. 代码推到 GitHub 仓库（main 分支）
2. 仓库 **Settings → Secrets and variables → Actions** 添加：

   | Secret | 说明 |
   |--------|------|
   | `SSH_HOST` | 服务器 IP |
   | `SSH_USER` | SSH 用户名 |
   | `SSH_KEY` | SSH 私钥（`cat ~/.ssh/id_ed25519` 的内容） |
   | `SSH_PORT` | 端口，可选，默认 22 |

3. 服务器上一次性登录 GHCR（私有仓库需要）：

   ```bash
   # GitHub → Settings → Developer settings → Personal access tokens 生成 read:packages 权限 token
   echo "ghp_xxxx" | docker login ghcr.io -u GitHub用户名 --password-stdin
   ```

4. 服务器 `.env` 中追加镜像地址（把 `<owner>/<repo>` 换成你的）：

   ```bash
   BACKEND_IMAGE=ghcr.io/<owner>/<repo>/backend:latest
   FRONTEND_IMAGE=ghcr.io/<owner>/<repo>/frontend:latest
   ```

5. 服务器上预先放好配置文件（首次手动）：

   ```bash
   # 在服务器 /opt/workbench 下放：docker-compose.yml docker-compose.prod.yml Caddyfile .env
   ```

之后每次 `git push origin main`：自动跑测试 → 构建镜像 → 推 GHCR → SSH 到服务器
`pull + up -d` → 健康检查。也可以在 Actions 页面手动触发（workflow_dispatch）。

> 💡 服务器拉 ghcr.io 慢的话：可换阿里云容器镜像服务（ACR 个人版免费），
> 把 workflow 里的 registry 改掉即可。

## 4. 验证

```bash
# 服务器上
curl http://127.0.0.1:8000/api/health     # → {"status":"ok"}
# 浏览器
https://example.com                        # 首页（钢琴在等你）
https://example.com/admin                  # 工作台登录
```

## 4.5 AI 智能体与知识库（升级说明）

AI 对话为 deepagents 智能体 + pgvector 知识库。**所有 AI 配置均可在网页「设置 → AI 服务」完成，无需改服务器 `.env`**：

1. 登录管理后台 → 设置 → AI 服务
2. 选择接口协议（OpenAI Chat Completions / OpenAI Responses / Anthropic Messages），填 Base URL、API Key、模型名 → 保存（立即生效）→ 点「测试连接」验证
3. 知识库向量服务同理（可与聊天不同服务商，如 SiliconFlow bge-m3），保存后点「重建知识库索引」
4. 在「AI 对话」里问"我的笔记里写过什么"验证检索链路：气泡上方会出现"正在检索知识库…"状态

服务器 `.env` 里的 `OPENAI_*` / `EMBEDDING_*` 仍作兜底默认值（设置页配置优先）。

## 5. 日常运维

```bash
cd /opt/workbench
docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f backend   # 看日志
docker compose -f docker-compose.yml -f docker-compose.prod.yml restart backend   # 重启后端
docker compose -f docker-compose.yml -f docker-compose.prod.yml down              # 停止（数据保留）
```

**数据库备份**（建议加 crontab 每天跑）：

```bash
# crontab -e
0 3 * * * docker exec workbench-db pg_dump -U workbench workbench | gzip > /opt/workbench/backup-$(date +\%F).sql.gz
```

## 架构说明（生产模式）

```
用户浏览器
   │ https (443)
   ▼
Caddy（自动 HTTPS） ──► frontend Caddy(80) ──► /api 反代 ──► FastAPI(8000)
                                              静态文件（React 构建产物）
FastAPI ──► PostgreSQL（仅容器网络可达，不对公网暴露）
```
