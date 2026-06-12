from pydantic import BaseModel


class ChatRequest(BaseModel):
    session_id: str
    text: str
    image: str


class ChatResponse(BaseModel):
    response: str
