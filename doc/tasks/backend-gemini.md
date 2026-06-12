# Gemini AI 服务

- [ ] 实现 `backend/core/gemini.py`：GeminiClient 封装类
  - 初始化时配置 API key、加载 model
  - `generate(contents)` 方法调用 Gemini API
  - 注入 System Prompt
- [ ] 实现 `backend/service/chat_service.py`：
  - `process_chat(session_id, user_text, user_image)` 主方法
  - `_build_contents(history, current_text, current_image)` 构建请求
  - 调用 Gemini API 后保存对话到 session
- [ ] API key 为空时启动校验
- [ ] 编写 pytest 测试（mock Gemini API）：
  - _build_contents 正确拼接历史和当前请求
  - process_chat 正确保存每一轮
  - 无效 session_id 抛 ValueError
