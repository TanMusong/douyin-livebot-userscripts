import { GM_xmlhttpRequest } from '$';
import type { AIChatPreset, AIConfigSnapshot, IConfig } from '../config/types';
import { loadConfig } from '../config/store';
import { Module } from '../shared/modules';
import type { AiThinkingLevel } from '../types/ai';
import { log } from '../utils/logger';

/** 从低到高的思考档位，探测取第一个可用档位即为最低思考配置；auto 为兜底（不传思考参数） */
const THINKING_LADDER: AiThinkingLevel[] = ['off', 'minimal', 'low', 'medium', 'high', 'auto'];

/** OpenAI 兼容接口 reasoning_effort 取值，auto 不传该参数 */
const OPENAI_EFFORT: Record<AiThinkingLevel, string | null> = {
	off: 'none',
	minimal: 'minimal',
	low: 'low',
	medium: 'medium',
	high: 'high',
	auto: null,
};

/** 推理 token 计入 max_completion_tokens，需为思考预留余量 */
const OPENAI_THINKING_HEADROOM: Record<AiThinkingLevel, number> = {
	off: 0,
	minimal: 512,
	low: 2048,
	medium: 8192,
	high: 32768,
	auto: 4096,
};

/** Anthropic thinking 配置：off 显式关闭，auto 省略该字段，其余为思考预算 */
const ANTHROPIC_BUDGET: Record<AiThinkingLevel, number | null> = {
	off: 0,
	minimal: 1024,
	low: 2048,
	medium: 8192,
	high: 16384,
	auto: null,
};

const REQUEST_TIMEOUT_MS = 30000;

interface ChatMessage {
	role: 'system' | 'user' | 'assistant';
	content: string;
}

interface WireRequest {
	url: string;
	headers: Record<string, string>;
	body: string;
}

interface ProbeAttempt {
	ok: boolean;
	fatal: boolean;
	message: string;
}

export function toAIConfigSnapshot(cfg: IConfig): AIConfigSnapshot {
	return {
		aiEnabled: cfg.aiEnabled,
		aiApiType: cfg.aiApiType,
		aiModel: cfg.aiModel,
		aiApiUrl: cfg.aiApiUrl,
		aiApiKey: cfg.aiApiKey,
		aiThinkingLevel: cfg.aiThinkingLevel,
	};
}

export class AIService {
	public constructor() { }

	public async chat(preset: AIChatPreset, module: Module): Promise<string> {
		const cfg = loadConfig();
		if (!cfg.aiEnabled || !cfg.aiApiUrl || !cfg.aiApiKey || !cfg.aiModel) {
			log.warn(module, 'AI配置未完成，跳过AI调用');
			throw new Error('AI配置未完成');
		}

		const messages: ChatMessage[] = [
			{ role: 'system', content: preset.systemPrompt },
			{ role: 'user', content: preset.userPrompt },
		];
		const request = this.buildRequest(cfg, messages, cfg.aiThinkingLevel, preset.maxTokens ?? 80);
		const text = await this.send(request, module);
		return this.cleanOutput(text);
	}

	/** 以已保存的思考档位做一次连通性测试 */
	public async testChat(snapshot: AIConfigSnapshot): Promise<void> {
		const request = this.buildRequest(snapshot, this.buildTestMessages(), snapshot.aiThinkingLevel, 32);
		const text = await this.send(request, Module.CORE);
		if (!text) {
			throw new Error('AI返回内容为空');
		}
	}

	/**
	 * 思考降级探测：先尝试关闭思考，失败后依次尝试更低的思考档位，
	 * 返回第一个可用档位（即可用的最低思考配置）。鉴权/网络类错误直接中断。
	 */
	public async probeThinkingLevel(snapshot: AIConfigSnapshot): Promise<AiThinkingLevel> {
		const messages = this.buildTestMessages();
		let firstError = '';

		for (const level of THINKING_LADDER) {
			const result = await this.tryLevel(snapshot, messages, level);
			if (result.ok) {
				return level;
			}
			if (!firstError) {
				firstError = result.message;
			}
			if (result.fatal) {
				break;
			}
		}

		throw new Error(firstError || '未找到可用的思考配置');
	}

	private async tryLevel(
		snapshot: AIConfigSnapshot,
		messages: ChatMessage[],
		level: AiThinkingLevel,
	): Promise<ProbeAttempt> {
		try {
			const request = this.buildRequest(snapshot, messages, level, 32);
			const text = await this.send(request, Module.CORE);
			if (!text) {
				return { ok: false, fatal: false, message: 'AI返回内容为空' };
			}
			return { ok: true, fatal: false, message: '' };
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			return {
				ok: false,
				fatal: error instanceof AiRequestError && error.fatal,
				message,
			};
		}
	}

	private buildTestMessages(): ChatMessage[] {
		return [
			{ role: 'system', content: '你是一个直播助手配置测试机器人。请简短回复“测试通过”。' },
			{ role: 'user', content: '请回复：测试通过' },
		];
	}

	private buildRequest(
		cfg: AIConfigSnapshot,
		messages: ChatMessage[],
		thinking: AiThinkingLevel,
		maxTokens: number,
	): WireRequest {
		if (cfg.aiApiType === 'anthropic') {
			return this.buildAnthropicRequest(cfg, messages, thinking, maxTokens);
		}
		return this.buildOpenAIRequest(cfg, messages, thinking, maxTokens);
	}

	private buildOpenAIRequest(
		cfg: AIConfigSnapshot,
		messages: ChatMessage[],
		thinking: AiThinkingLevel,
		maxTokens: number,
	): WireRequest {
		// 仅发送通用参数：采样参数（temperature 等）对推理模型普遍不兼容
		const body: Record<string, unknown> = {
			model: cfg.aiModel,
			messages,
			max_completion_tokens: maxTokens + OPENAI_THINKING_HEADROOM[thinking],
		};
		const effort = OPENAI_EFFORT[thinking];
		if (effort !== null) {
			body.reasoning_effort = effort;
		}

		return {
			url: this.buildOpenAIUrl(cfg.aiApiUrl),
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${cfg.aiApiKey}`,
			},
			body: JSON.stringify(body),
		};
	}

	private buildAnthropicRequest(
		cfg: AIConfigSnapshot,
		messages: ChatMessage[],
		thinking: AiThinkingLevel,
		maxTokens: number,
	): WireRequest {
		const system = messages
			.filter((m) => m.role === 'system')
			.map((m) => m.content)
			.join('\n');
		const rest = messages.filter((m) => m.role !== 'system');

		const budget = ANTHROPIC_BUDGET[thinking];
		const body: Record<string, unknown> = {
			model: cfg.aiModel,
			// max_tokens 需覆盖思考预算，开启思考时会被接口校验
			max_tokens: budget !== null && budget > 0 ? budget + maxTokens : maxTokens,
			messages: rest,
		};
		if (system) {
			body.system = system;
		}
		if (budget !== null) {
			body.thinking = budget > 0
				? { type: 'enabled', budget_tokens: budget }
				: { type: 'disabled' };
		}

		return {
			url: this.buildAnthropicUrl(cfg.aiApiUrl),
			headers: {
				'Content-Type': 'application/json',
				'x-api-key': cfg.aiApiKey,
				'anthropic-version': '2023-06-01',
			},
			body: JSON.stringify(body),
		};
	}

	private buildOpenAIUrl(baseUrl: string): string {
		const base = baseUrl.trim().replace(/\/+$/, '');
		if (/\/chat\/completions$/i.test(base)) {
			return base;
		}
		if (/\/v1$/i.test(base)) {
			return `${base}/chat/completions`;
		}
		return `${base}/v1/chat/completions`;
	}

	private buildAnthropicUrl(baseUrl: string): string {
		const base = baseUrl.trim().replace(/\/+$/, '');
		if (/\/messages$/i.test(base)) {
			return base;
		}
		if (/\/v1$/i.test(base)) {
			return `${base}/messages`;
		}
		return `${base}/v1/messages`;
	}

	private send(request: WireRequest, module: Module): Promise<string> {
		return new Promise<string>((resolve, reject) => {
			GM_xmlhttpRequest({
				method: 'POST',
				url: request.url,
				headers: request.headers,
				data: request.body,
				timeout: REQUEST_TIMEOUT_MS,
				onload: (response) => {
					const parsed = this.parseResponse(response.status, response.responseText);
					if (parsed.ok) {
						resolve(parsed.text);
					} else {
						log.error(module, 'AI请求失败', parsed.message);
						reject(new AiRequestError(parsed.message, parsed.fatal));
					}
				},
				onerror: () => {
					log.error(module, 'AI网络请求失败');
					reject(new AiRequestError('网络请求失败，请检查接口地址', true));
				},
				ontimeout: () => {
					log.error(module, 'AI请求超时');
					reject(new AiRequestError('请求超时，请稍后重试', true));
				},
			});
		});
	}

	private parseResponse(
		status: number,
		responseText: string,
	): { ok: boolean; text: string; message: string; fatal: boolean } {
		const fatal = status === 401 || status === 403 || status === 404 || status === 429;

		let payload: unknown;
		try {
			payload = JSON.parse(responseText) as unknown;
		} catch {
			return {
				ok: false,
				text: '',
				message: `响应解析失败(HTTP ${status})`,
				fatal,
			};
		}

		if (status < 200 || status >= 300) {
			return {
				ok: false,
				text: '',
				message: this.extractErrorMessage(payload) || `请求失败(HTTP ${status})`,
				fatal,
			};
		}

		const text = this.extractText(payload);
		if (!text) {
			return { ok: false, text: '', message: 'AI返回内容为空', fatal: false };
		}
		return { ok: true, text, message: '', fatal: false };
	}

	private extractText(payload: unknown): string {
		const data = payload as {
			choices?: Array<{ message?: { content?: unknown } }>;
			content?: Array<{ type?: string; text?: string }>;
		};

		// Anthropic: content 为分块数组，仅取文本块
		if (Array.isArray(data.content)) {
			return data.content
				.filter((block) => block?.type === 'text' && typeof block.text === 'string')
				.map((block) => block.text as string)
				.join('')
				.trim();
		}

		// OpenAI 兼容: choices[0].message.content
		const content = data.choices?.[0]?.message?.content;
		if (typeof content === 'string') {
			return content.trim();
		}
		return '';
	}

	private extractErrorMessage(payload: unknown): string {
		const data = payload as {
			error?: { message?: string } | string;
			message?: string;
		};
		if (typeof data.error === 'string') {
			return data.error;
		}
		if (typeof data.error?.message === 'string') {
			return data.error.message;
		}
		if (typeof data.message === 'string') {
			return data.message;
		}
		return '';
	}

	private cleanOutput(content: string): string {
		return content
			.replace(/<think>[\s\S]*?<\/think>/g, '')
			.replace(/<thinking>[\s\S]*?<\/thinking>/g, '')
			.trim();
	}
}

class AiRequestError extends Error {
	public readonly fatal: boolean;

	public constructor(message: string, fatal: boolean) {
		super(message);
		this.name = 'AiRequestError';
		this.fatal = fatal;
	}
}
