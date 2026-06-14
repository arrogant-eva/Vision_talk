from core.gemini import llm_client
from models.session import DialogueRound

from service import session_service


def process_chat(session_id: str, user_text: str, user_image: str) -> str:
    session = session_service.get_session(session_id)
    if not session:
        raise ValueError(f"Session not found: {session_id}")

    messages = _build_messages(session.history, user_text, user_image)
    ai_response = llm_client.generate(messages)
    session.add_round(user_text, user_image, ai_response)

    return ai_response


def _ensure_data_url(image: str) -> str:
    """确保图片 URL 是完整的 data URL，避免重复添加前缀。"""
    if image.startswith("data:image/"):
        return image
    return f"data:image/jpeg;base64,{image}"


def _build_messages(
    history: list[DialogueRound],
    current_text: str,
    current_image: str,
) -> list[dict]:
    messages: list[dict] = []

    if history:
        messages.append({"role": "system", "content": "你是AI视觉对话助手。"})

    for round_ in history:
        user_content: list[dict] = [{"type": "text", "text": round_.user_text}]
        if round_.user_image:
            user_content.append({
                "type": "image_url",
                "image_url": {"url": _ensure_data_url(round_.user_image)},
            })
        messages.append({"role": "user", "content": user_content})
        messages.append({"role": "assistant", "content": round_.ai_response})

    current_content: list[dict] = [{"type": "text", "text": current_text}]
    if current_image:
        current_content.append({
            "type": "image_url",
            "image_url": {"url": _ensure_data_url(current_image)},
        })
    messages.append({"role": "user", "content": current_content})

    return messages
