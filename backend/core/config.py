from pydantic_settings import BaseSettings
from dotenv import load_dotenv
import os

# 加载 .env 文件
load_dotenv()

class Settings(BaseSettings):
    # LLM API（OpenAI 兼容接口）
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY")
    GEMINI_BASE_URL: str = os.getenv("GEMINI_BASE_URL")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL")

    # 对话配置
    MAX_HISTORY_ROUNDS: int = 10

    # 服务配置
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
