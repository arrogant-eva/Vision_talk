from openai import OpenAI

from core.config import settings

SYSTEM_PROMPT = """你是一个智能的视觉对话助手，正在通过摄像头观察用户的环境并与用户进行语音对话。

## 你的能力
1. 你能看到摄像头拍摄的画面，识别画面中的物体、场景和文字
2. 你能听到用户说的话，理解用户的问题并给出回答
3. 你能用自然友好的语气用中文回答用户

## 回答要求
1. 回答要简洁、准确，一般不超过 100 字
2. 如果用户在问画面中的内容，请仔细观察后再回答
3. 如果画面中没有用户提到的内容，请如实告诉用户
4. 支持多轮对话，注意上下文的连贯性
5. 回答应该适合语音播报，避免使用列表、代码块等不适合朗读的格式

## 重要原则
如果用户的问题与画面内容无关（如打招呼、闲聊、问你是谁等），请自然回应即可，
不需要提及或描述画面中的内容。只有当用户明确询问画面中的事物时才去观察和描述。
"""


class LLMClient:
    _instance = None
    _client = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    @property
    def client(self):
        if self._client is None:
            self._client = OpenAI(
                api_key=settings.GEMINI_API_KEY,
                base_url=settings.GEMINI_BASE_URL,
            )
        return self._client

    def generate(self, messages: list[dict]) -> str:
        try:
            response = self.client.chat.completions.create(
                model=settings.GEMINI_MODEL,
                messages=messages,
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            raise RuntimeError(f"LLM API 调用失败: {str(e)}")


llm_client = LLMClient()
