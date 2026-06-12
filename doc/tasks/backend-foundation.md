# 后端基础搭建

- [ ] 创建 `backend/` 目录结构（api/、core/、models/、service/）
- [ ] 创建 `requirements.txt`（fastapi, uvicorn, pydantic, pydantic-settings, google-generativeai, python-multipart）
- [ ] 实现 `backend/core/config.py`：从环境变量 / .env 读取配置
- [ ] 实现 `backend/models/chat.py`：ChatRequest、ChatResponse Pydantic 模型
- [ ] 实现 `backend/models/session.py`：SessionCreateResponse、SessionClearRequest、SessionClearResponse、DialogueRound、Session
- [ ] 实现 `backend/main.py`：FastAPI 应用入口，注册 CORS 中间件，挂载路由
- [ ] 配置 mypy 和 ruff
- [ ] 编写 pytest 测试：测试数据模型创建和验证
