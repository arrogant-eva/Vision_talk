import { CONFIG } from '../config'
import type { ChatRequest, ChatResponse, SessionResponse } from '../types'

const API_BASE = CONFIG.API_BASE

async function request<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 15000)

  try {
    const res = await fetch(`${API_BASE}${url}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    clearTimeout(timeoutId)

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: `请求失败: ${res.status}` }))
      throw new Error(err.detail || `请求失败: ${res.status}`)
    }
    return res.json()
  } catch (e) {
    clearTimeout(timeoutId)
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new Error('请求超时，请重试')
    }
    throw e
  }
}

export async function createSession(): Promise<SessionResponse> {
  return request('/session/create', {})
}

export async function sendChat(req: ChatRequest): Promise<ChatResponse> {
  return request('/chat', req)
}

export async function clearSession(sessionId: string): Promise<{ status: string }> {
  return request('/session/clear', { session_id: sessionId })
}
