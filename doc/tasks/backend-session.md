# 会话管理服务

- [ ] 实现 `backend/service/session_service.py`：
  - `create_session()` → 生成 UUID，创建 Session 实例，存入内存字典
  - `get_session(session_id)` → 从内存字典查找并返回
  - `clear_session(session_id)` → 清空指定 Session 的 history
- [ ] Session.history 自动裁剪：超过 max_rounds 时丢弃最旧记录
- [ ] 编写 pytest 测试：
  - 创建返回不同 UUID
  - get_session 存在/不存在
  - clear_session 不影响其他 session
  - 超出 max_rounds 正确丢弃
