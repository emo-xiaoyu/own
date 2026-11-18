from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Personal Workbench"
    debug: bool = False

    # 数据库
    database_url: str = "postgresql+asyncpg://workbench:workbench@localhost:5432/workbench"

    # 认证
    jwt_secret: str = "dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 14  # 14 天
    admin_username: str = "admin"
    admin_password: str = "changeme123"

    # AI（OpenAI 兼容接口）
    openai_base_url: str = ""
    openai_api_key: str = ""
    openai_model: str = "glm-4.7"

    # 知识库向量 embedding（与聊天模型可不同服务商）
    embedding_base_url: str = "https://api.siliconflow.cn/v1"
    embedding_api_key: str = ""
    embedding_model: str = "BAAI/bge-m3"

    # 园丁联网搜索（web_search 工具）
    agent_web_search_enabled: bool = True
    # 逗号分隔的服务商顺序，按序尝试：baidu（百度千帆 AI 搜索）/ zhipu（智谱搜索，复用聊天密钥）
    agent_web_search_providers: str = "zhipu"
    agent_web_search_baidu_url: str = "https://qianfan.baidubce.com/v2/ai_search/web_search"
    agent_web_search_baidu_api_key: str = ""

    # CORS 允许的前端来源
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
