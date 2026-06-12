import os

# 测试前设置环境变量，避免 OpenAI 客户端初始化报错
os.environ.setdefault("GEMINI_API_KEY", "test-key")
os.environ.setdefault("OPENAI_API_KEY", "test-key")
