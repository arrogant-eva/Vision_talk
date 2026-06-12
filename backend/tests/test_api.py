import sys

sys.path.insert(0, "backend")

from unittest.mock import patch

from fastapi.testclient import TestClient
from main import app
from service import session_service

client = TestClient(app)


def setup_function():
    session_service._sessions.clear()


class TestSessionAPI:
    def test_create_session_returns_200(self):
        resp = client.post("/api/session/create", json={})
        assert resp.status_code == 200
        data = resp.json()
        assert "session_id" in data
        assert len(data["session_id"]) > 0

    def test_clear_session_returns_200(self):
        create_resp = client.post("/api/session/create", json={})
        session_id = create_resp.json()["session_id"]

        resp = client.post("/api/session/clear", json={"session_id": session_id})
        assert resp.status_code == 200
        assert resp.json()["status"] == "cleared"


class TestChatAPI:
    @patch("service.chat_service.llm_client")
    def test_chat_normal_flow(self, mock_llm):
        mock_llm.generate.return_value = "这是一个测试回答"

        create_resp = client.post("/api/session/create", json={})
        session_id = create_resp.json()["session_id"]

        resp = client.post("/api/chat", json={
            "session_id": session_id,
            "text": "这是什么",
            "image": "base64img",
        })

        assert resp.status_code == 200
        assert resp.json()["response"] == "这是一个测试回答"

    def test_chat_invalid_session_returns_404(self):
        resp = client.post("/api/chat", json={
            "session_id": "nonexistent",
            "text": "hello",
            "image": "",
        })
        assert resp.status_code == 404
        assert "会话不存在" in resp.json()["detail"]

    def test_chat_empty_params_returns_400(self):
        create_resp = client.post("/api/session/create", json={})
        session_id = create_resp.json()["session_id"]

        resp = client.post("/api/chat", json={
            "session_id": session_id,
            "text": "",
            "image": "",
        })
        assert resp.status_code == 400
        assert "文字和图片不能同时为空" in resp.json()["detail"]

    @patch("service.chat_service.llm_client")
    def test_chat_gemini_error_returns_502(self, mock_llm):
        mock_llm.generate.side_effect = RuntimeError("LLM API 调用失败: timeout")

        create_resp = client.post("/api/session/create", json={})
        session_id = create_resp.json()["session_id"]

        resp = client.post("/api/chat", json={
            "session_id": session_id,
            "text": "hello",
            "image": "img",
        })

        assert resp.status_code == 502
        assert "LLM" in resp.json()["detail"]
