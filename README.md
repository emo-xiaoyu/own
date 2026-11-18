# 个人工作台 Personal Workbench

一个 **React + FastAPI** 的个人网站 + 私有工作台：对外是个人主页与博客，对内是知识库笔记、待办管理与 AI 对话助手。

## 功能

| 模块 | 说明 |
|------|------|
| 🏠 个人主页 | 昵称/简介/头像/社交链接 + 最新文章（内容可在「设置」里维护） |
| ✍️ 博客 | Markdown 撰写、草稿/发布状态、标签、自动中文 slug |
| 📒 知识库笔记 | Markdown 编辑 + 实时预览、标签、置顶、全文搜索 |
| ✅ 待办 | 优先级、截止时间、完成状态，未完成/高优先级自动排前 |
| 💬 AI 对话 | deepagents 智能体（规划 + 工具调用）、多会话管理、SSE 流式输出、可中途停止 |
| 📚 知识库 RAG | 笔记与已发布文章自动切片向量化（pgvector），智能体检索作答并标注来源 |
| 🔐 认证 | JWT 单用户登录，公开区/工作台分区 |

## 技术栈

- **前端**：Vite 8 · React 19 · TypeScript · Tailwind CSS v4 · TanStack Query · Zustand · react-markdown
- **后端**：FastAPI · SQLAlchemy 2.0 (async) · Alembic · PyJWT · openai SDK
- **数据库**：PostgreSQL 17（pgvector 镜像，为后续知识库 RAG 预留）
- **部署**：Docker Compose（frontend / backend / db 三容器）

## 快速开始

### 1. 准备配置

```bash
cp .env.example .env
```

按需修改 `.env`：

```bash
ADMIN_USERNAME=admin          # 工作台登录账号（首次启动自动创建）
ADMIN_PASSWORD=changeme123    # 登录密码，务必修改
JWT_SECRET=please-change-me   # 随机长字符串

# AI（可选；推荐装好后直接在「设置 → AI 服务」页配置，优先级更高且免重启）
OPENAI_BASE_URL=              # 如 https://open.bigmodel.cn/api/paas/v4
OPENAI_API_KEY=
OPENAI_MODEL=glm-4.7

# 知识库向量索引（可选，可与 AI 不同服务商；默认 SiliconFlow bge-m3）
EMBEDDING_BASE_URL=https://api.siliconflow.cn/v1
EMBEDDING_API_KEY=
EMBEDDING_MODEL=BAAI/bge-m3
```

### 2. 一键启动

```bash
docker compose up -d --build
```

- 前端：http://localhost:3000
- 后端 API 文档（Swagger）：http://localhost:8000/docs

首次启动会自动执行数据库迁移并创建管理员账号。

### 3. 使用

1. 打开 http://localhost:3000 → 右上角「登录」进入工作台
2. 「设置」里填写个人信息（展示在公开主页）
3. 「博客」写第一篇文章 → 发布后主页/博客页可见
4. 配好 `.env` 里的 AI 参数后重启，即可在「AI 对话」使用流式助手

## 部署到云服务器（2c2g 即可）

完整指南见 **[docs/deploy.md](docs/deploy.md)**，两种方式：

| 方式 | 适用 | 原理 |
|------|------|------|
| `./scripts/deploy.sh user@服务器IP` | 国内服务器（推荐） | 本地构建镜像 → SSH 直传 → 远程重启，无需镜像仓库 |
| GitHub Actions（`.github/workflows/deploy.yml`） | 代码在 GitHub | push 后自动：测试 → 构建 → 推 GHCR → SSH 部署 |

生产配置（`docker-compose.prod.yml`）：Caddy 自动 HTTPS（绑域名即证书）、数据库不暴露公网、后端仅本机回环。
服务器空闲内存占用约 400-500MB，注意**不要在 2G 服务器上构建镜像**。

## 本地开发（不走 Docker）

```bash
# 后端（需本地 PostgreSQL，或只跑 db 容器：docker compose up -d db）
cd backend
uv sync --dev
# DATABASE_URL 改指向 localhost（.env 里）
uv run alembic upgrade head
uv run uvicorn app.main:app --reload

# 前端（vite dev server 自动代理 /api -> localhost:8000）
cd frontend
npm install
npm run dev    # http://localhost:5173
```

## 测试

```bash
cd backend
uv run pytest          # 25 个接口测试（内存 SQLite，无需真实数据库）
```

## 常用命令

| 命令 | 说明 |
|------|------|
| `docker compose up -d --build` | 构建并启动全部服务 |
| `docker compose logs -f backend` | 查看后端日志 |
| `docker compose down` | 停止（数据保留在 pgdata 卷） |
| `docker compose down -v` | 停止并删除数据 |

## 目录结构

```
├── docker-compose.yml    # 三容器编排
├── .env.example          # 环境变量模板
├── backend/              # FastAPI 后端
│   ├── app/
│   │   ├── api/          # 路由：auth/profile/posts/notes/todos/chat
│   │   ├── models/       # SQLAlchemy 模型
│   │   ├── schemas/      # Pydantic 请求/响应
│   │   ├── services/     # agent_service(deepagents 智能体) + knowledge_service(向量检索)
│   │   └── core/         # 配置/JWT/依赖注入
│   ├── alembic/          # 数据库迁移
│   └── tests/            # pytest
└── frontend/             # React SPA
    └── src/
        ├── pages/public/ # 主页、博客（无需登录）
        ├── pages/admin/  # 工作台（仪表盘/笔记/待办/博客/AI/设置）
        ├── components/   # ui 组件 + 布局 + Markdown 渲染
        └── lib/          # api 客户端(含 SSE)、auth、主题
```

## AI 智能体与知识库架构

AI 对话由 **deepagents** 智能体驱动（跑在 LangGraph 上），通过 `search_knowledge` 工具检索个人知识库：

```
POST /api/chat/sessions/{id}/completions (SSE)
  → agent_service: create_deep_agent(ChatOpenAI + search_knowledge 工具)
      → knowledge_service: Markdown 切片 → SiliconFlow bge-m3 embedding → pgvector
```

- **笔记/文章保存时自动重建索引**；设置页可手动「重建知识库索引」全量兜底
- 文章仅已发布的进知识库；检索结果会标注来源
- 向量表由 langchain-postgres 管理（`langchain_pg_*`），扩展由迁移自动启用

## 后续规划（架构已预留）

- **模型切换**：`.env` 改 `OPENAI_BASE_URL` / `OPENAI_MODEL` 即可切换智谱/DeepSeek/Kimi/中转等任意兼容服务
- **更多工具**：agent_service 的 tools 列表加函数即可扩展（如「创建待办」「生成周报草稿」）
