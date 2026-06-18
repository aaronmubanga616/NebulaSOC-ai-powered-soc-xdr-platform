import { getApiBaseUrl } from "@/src/lib/api-base";
import type {
  AIChatResponse,
  AIConversationMessage,
  AIProviderHealth,
} from "@/src/types/ai.ts";

const API_BASE_URL = getApiBaseUrl();

function getToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem("token");
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    throw new Error("Session expired. Please sign in again.");
  }

  if (!response.ok) {
    const detail = payload?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : detail
          ? JSON.stringify(detail)
          : `Request failed (${response.status})`,
    );
  }

  return payload as T;
}

export function fetchAIHealth(): Promise<AIProviderHealth> {
  return request<AIProviderHealth>("/ai/health");
}

export function sendAIMessage(
  message: string,
  sessionId: string,
  includeContext = true,
): Promise<AIChatResponse> {
  return request<AIChatResponse>("/ai/chat", {
    method: "POST",
    body: JSON.stringify({
      message,
      session_id: sessionId,
      include_context: includeContext,
    }),
  });
}

export async function fetchConversation(
  sessionId: string,
): Promise<AIConversationMessage[]> {
  const response = await request<{
    items: AIConversationMessage[];
  }>(`/ai/conversations/${encodeURIComponent(sessionId)}`);

  return response.items;
}

export function clearConversation(
  sessionId: string,
): Promise<{ cleared: boolean }> {
  return request<{ cleared: boolean }>(
    `/ai/conversations/${encodeURIComponent(sessionId)}`,
    {
      method: "DELETE",
    },
  );
}
