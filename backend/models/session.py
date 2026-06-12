
from pydantic import BaseModel


class SessionCreateResponse(BaseModel):
    session_id: str


class SessionClearRequest(BaseModel):
    session_id: str


class SessionClearResponse(BaseModel):
    status: str


class DialogueRound(BaseModel):
    user_text: str
    user_image: str
    ai_response: str


class Session(BaseModel):
    id: str
    history: list[DialogueRound] = []
    max_rounds: int = 10

    def add_round(self, user_text: str, user_image: str, ai_response: str) -> None:
        round_ = DialogueRound(
            user_text=user_text,
            user_image=user_image,
            ai_response=ai_response,
        )
        self.history.append(round_)
        if len(self.history) > self.max_rounds:
            self.history = self.history[-self.max_rounds:]
