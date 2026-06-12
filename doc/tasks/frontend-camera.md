# 摄像头模块

- [ ] 实现 `src/composables/useCamera.ts`：
  - `startCamera(videoElement)`：调用 getUserMedia，设置视频流，启动定时截图
  - `stopCamera()`：停止截图定时器，停止所有轨道，释放资源
  - `getLatestFrame()`：返回最新 base64 截图
  - 状态管理：cameraStatus、latestFrame、errorMessage
  - 截图参数：640×360，JPEG 质量 0.7，间隔 2s
- [ ] 实现 `src/components/CameraPanel.vue`：
  - video 元素实时预览
  - canvas（隐藏）用于截图
  - 摄像头关闭/错误时显示占位提示
- [ ] 测试：
  - startCamera 正确设置 srcObject
  - stopCamera 正确停止所有轨道
  - 截图定时器间隔 2s
  - 摄像头不可用时 error 状态正确
