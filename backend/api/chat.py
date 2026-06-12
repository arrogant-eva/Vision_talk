from fastapi import APIRouter, HTTPException
from models.chat import ChatRequest, ChatResponse
from service import chat_service, session_service

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    session = session_service.get_session(request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    if not request.text.strip() and not request.image:
        raise HTTPException(status_code=400, detail="文字和图片不能同时为空")

    try:
        response_text = chat_service.process_chat(
            session_id=request.session_id,
            user_text=request.text,
            user_image=request.image,
        )
        return ChatResponse(response=response_text)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"服务器内部错误: {str(e)}")
