import uuid

from models.session import Session

_sessions: dict[str, Session] = {}


def create_session() -> Session:
    session_id = str(uuid.uuid4())
    session = Session(id=session_id)
    _sessions[session_id] = session
    return session


def get_session(session_id: str) -> Session | None:
    return _sessions.get(session_id)


def clear_session(session_id: str) -> bool:
    if session_id in _sessions:
        _sessions[session_id].history = []
        return True
    return False
