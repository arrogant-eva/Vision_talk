import sys

sys.path.insert(0, "backend")

from service import session_service


def setup_function():
    session_service._sessions.clear()


class TestSessionService:
    def test_create_session_returns_unique_ids(self):
        s1 = session_service.create_session()
        s2 = session_service.create_session()
        assert s1.id != s2.id

    def test_get_session_exists(self):
        created = session_service.create_session()
        found = session_service.get_session(created.id)
        assert found is not None
        assert found.id == created.id

    def test_get_session_not_exists(self):
        result = session_service.get_session("nonexistent-id")
        assert result is None

    def test_clear_session_clears_history(self):
        session = session_service.create_session()
        session.add_round("hi", "", "hello")
        assert len(session.history) == 1

        success = session_service.clear_session(session.id)
        assert success is True
        assert len(session.history) == 0

    def test_clear_session_does_not_affect_others(self):
        s1 = session_service.create_session()
        s2 = session_service.create_session()
        s1.add_round("hi", "", "hello")

        session_service.clear_session(s1.id)
        assert len(s1.history) == 0
        assert s2.id in session_service._sessions

    def test_clear_nonexistent_session_returns_false(self):
        result = session_service.clear_session("nonexistent")
        assert result is False

    def test_max_rounds_discards_oldest(self):
        session = session_service.create_session()
        session.max_rounds = 3
        for i in range(5):
            session.add_round(f"msg{i}", "", f"resp{i}")
        assert len(session.history) == 3
        assert session.history[0].user_text == "msg2"
        assert session.history[-1].user_text == "msg4"
