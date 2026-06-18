export interface AIProviderHealth {
  ollama: {
    enabled: boolean;
    available: boolean;
    model: string;
    url: string;
  };
  cloud: {
    enabled: boolean;
    available: boolean;
    model: string;
  };
  fallback_order: string[];
}

export interface AIChatResponse {
  answer: string;
  provider: string;
  model: string;
  confidence: number;
  sources: string[];
  session_id: string;
  context_items: number;
}

export interface AIConversationMessage {
  role: "user" | "assistant";
  content: string;
}
