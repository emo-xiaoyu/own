FROM python:3.12-slim

WORKDIR /app

# 依赖清单由 uv export 生成（见 pyproject.toml），与本地开发锁定同一批版本
COPY requirements.txt ./

# 使用清华 PyPI 镜像，国内服务器/本地构建都稳定快速
RUN pip install --no-cache-dir -i https://pypi.tuna.tsinghua.edu.cn/simple -r requirements.txt

COPY . .

EXPOSE 8000

# 启动前先执行数据库迁移，再起服务
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
