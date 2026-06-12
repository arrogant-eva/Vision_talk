from contextlib import asynccontextmanager

from api.chat import router as chat_router
from api.session import router as session_router
from core.config import settings
from core.gemini import LLMClient
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not settings.GEMINI_API_KEY:
        print("警告: GEMINI_API_KEY 未设置，LLM 服务无法使用")
    LLMClient()
    yield


app = FastAPI(title="AI 视觉对话助手", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_router, prefix="/api")
app.include_router(session_router, prefix="/api")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)
