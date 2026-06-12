# 后端 API 路由

- [ ] 实现 `backend/api/session.py`：
  - `POST /api/session/create` → 返回新 session_id
  - `POST /api/session/clear` → 清空会话历史
- [ ] 实现 `backend/api/chat.py`：
  - `POST /api/chat` → 接收 ChatRequest，返回 ChatResponse
  - Session 不存在返回 404
  - 文字和图片同时为空返回 400
  - Gemini 调用失败返回 502
- [ ] 编写 pytest 测试（TestClient）：
  - /api/session/create 返回 200 + 新 session_id
  - /api/chat 正常对话流程 200
  - /api/chat 无效 session_id 返回 404
  - /api/chat 空参数返回 400
  - /api/session/clear 返回 200
