import sys

sys.path.insert(0, "backend")

from unittest.mock import patch

import pytest
from models.session import DialogueRound
from service import chat_service, session_service


def setup_function():
    session_service._sessions.clear()


class TestBuildMessages:
    def test_empty_history(self):
        result = chat_service._build_messages([], "hello", "imgdata")
        assert len(result) == 2  # system + user
        assert result[0]["role"] == "system"
        assert result[1]["role"] == "user"
        content = result[1]["content"]
        assert content[0]["type"] == "text"
        assert content[0]["text"] == "hello"
        assert content[1]["type"] == "image_url"
        assert "imgdata" in content[1]["image_url"]["url"]

    def test_with_history(self):
        history = [
            DialogueRound(user_text="prev_q", user_image="prev_img", ai_response="prev_a"),
        ]
        result = chat_service._build_messages(history, "q2", "img2")
        assert len(result) == 4  # system + user + assistant + user
        assert result[0]["role"] == "system"
        assert result[1]["role"] == "user"
        assert result[2]["role"] == "assistant"
        assert result[2]["content"] == "prev_a"
        assert result[3]["role"] == "user"

    def test_multiple_history_rounds(self):
        history = [
            DialogueRound(user_text="q1", user_image="i1", ai_response="a1"),
            DialogueRound(user_text="q2", user_image="i2", ai_response="a2"),
        ]
        result = chat_service._build_messages(history, "q3", "i3")
        assert len(result) == 6  # system + 2*(user+assistant) + user

    def test_no_image(self):
        result = chat_service._build_messages([], "hello", "")
        assert len(result) == 2  # system + user
        assert len(result[1]["content"]) == 1
        assert result[1]["content"][0]["type"] == "text"

    def test_history_without_image(self):
        history = [
            DialogueRound(user_text="prev_q", user_image="", ai_response="prev_a"),
        ]
        result = chat_service._build_messages(history, "q2", "")
        assert len(result[1]["content"]) == 1


class TestProcessChat:
    @patch("service.chat_service.llm_client")
    def test_process_chat_saves_round(self, mock_llm):
        mock_llm.generate.return_value = "AI answer"
        session = session_service.create_session()
        result = chat_service.process_chat(session.id, "hello", "imgdata")
        assert result == "AI answer"
        assert len(session.history) == 1
        assert session.history[0].user_text == "hello"
        assert session.history[0].ai_response == "AI answer"

    @patch("service.chat_service.llm_client")
    def test_process_chat_multiple_rounds(self, mock_llm):
        mock_llm.generate.return_value = "resp"
        session = session_service.create_session()
        chat_service.process_chat(session.id, "q1", "i1")
        chat_service.process_chat(session.id, "q2", "i2")
        assert len(session.history) == 2

    def test_invalid_session_id(self):
        with pytest.raises(ValueError, match="Session not found"):
            chat_service.process_chat("invalid", "text", "img")
