from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # LLM API（OpenAI 兼容接口）
    GEMINI_API_KEY: str = ""
    GEMINI_BASE_URL: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"

    # 对话配置
    MAX_HISTORY_ROUNDS: int = 10

    # 服务配置
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
