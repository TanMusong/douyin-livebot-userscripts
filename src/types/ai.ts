export interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenAIChatRequest {
  model: string;
  messages: OpenAIMessage[];
  temperature: number;
  max_completion_tokens: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  reasoning_effort?: 'none' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh' | 'max';
}

export interface OpenAIChatChoice {
  message?: OpenAIMessage;
}

export interface OpenAIChatResponse {
  choices?: OpenAIChatChoice[];
  error?: {
    message?: string;
    type?: string;
    code?: string;
  };
}
