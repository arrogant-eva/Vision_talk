from fastapi import APIRouter, HTTPException
from models.session import (
    SessionClearRequest,
    SessionClearResponse,
    SessionCreateResponse,
)
from service import session_service

router = APIRouter()


@router.post("/session/create", response_model=SessionCreateResponse)
async def create_session():
    session = session_service.create_session()
    return SessionCreateResponse(session_id=session.id)


@router.post("/session/clear", response_model=SessionClearResponse)
async def clear_session(request: SessionClearRequest):
    success = session_service.clear_session(request.session_id)
    if not success:
        raise HTTPException(status_code=404, detail="会话不存在")
    return SessionClearResponse(status="cleared")
