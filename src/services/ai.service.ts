import { GM_xmlhttpRequest } from '$';
import type { AIChatPreset, AIConfigSnapshot } from '../config/types';
import { loadConfig } from '../config/store';
import { Module } from '../shared/modules';
import type { OpenAIChatRequest, OpenAIChatResponse } from '../types/ai';
import { log } from '../utils/logger';

export class AIService {
	public constructor() { }

	public async chat(preset: AIChatPreset, module: Module): Promise<string> {
		const cfg = loadConfig();
		if (!cfg.aiEnabled || !cfg.aiApiUrl || !cfg.aiApiKey || !cfg.aiModel) {
			log.warn(module, 'AI配置未完成，跳过AI调用');
			throw new Error('AI配置未完成');
		}

		const requestBody: OpenAIChatRequest = {
			model: cfg.aiModel,
			messages: [
				{ role: 'system', content: preset.systemPrompt },
				{ role: 'user', content: preset.userPrompt },
			],
			reasoning_effort: "none",
			temperature: preset.temperature ?? 0.7,
			top_p: preset.topP ?? 1,
			frequency_penalty: preset.frequencyPenalty ?? 0,
			presence_penalty: preset.presencePenalty ?? 0,
			max_completion_tokens: preset.maxTokens ?? 80,
		};

		return this.sendChatRequest(requestBody, cfg.aiApiUrl, cfg.aiApiKey, module);
	}

	public async testChat(snapshot: AIConfigSnapshot): Promise<void> {
		if (!snapshot.aiEnabled || !snapshot.aiApiUrl || !snapshot.aiApiKey || !snapshot.aiModel) {
			throw new Error('AI配置未完成');
		}

		const requestBody: OpenAIChatRequest = {
			model: snapshot.aiModel,
			messages: [
				{ role: 'system', content: '你是一个直播助手配置测试机器人。请简短回复“测试通过”。' },
				{ role: 'user', content: '请回复：测试通过' },
			],
			reasoning_effort: "none",
			temperature: 0.2,
			top_p: 1,
			frequency_penalty: 0,
			presence_penalty: 0,
			max_completion_tokens: 32,
		};

		await this.sendChatRequest(requestBody, snapshot.aiApiUrl, snapshot.aiApiKey, Module.CORE);
	}

	private sendChatRequest(
		requestBody: OpenAIChatRequest,
		baseUrl: string,
		apiKey: string,
		module: Module,
	): Promise<string> {
		const url = this.buildChatUrl(baseUrl);
		return new Promise<string>((resolve, reject) => {
			GM_xmlhttpRequest({
				method: 'POST',
				url,
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${apiKey}`,
				},
				data: JSON.stringify(requestBody),
				onload: (response): void => {
					try {
						const data = JSON.parse(response.responseText) as OpenAIChatResponse;
						const content = data?.choices?.[0]?.message?.content;
						if (content) {
							const cleanedContent = this.cleanThinkTags(content.trim());
							resolve(cleanedContent);
						} else {
							log.info(module, 'AI返回数据异常', data);
							reject(new Error('AI返回数据异常'));
						}
					} catch (error) {
						log.error(module, '解析AI响应失败', error);
						reject(new Error('解析AI响应失败'));
					}
				},
				onerror: (error: unknown): void => {
					log.error(module, '调用AI失败', error);
					reject(new Error('调用AI失败'));
				},
			});
		});
	}

	private cleanThinkTags(content: string): string {
		return content.replace(/<think>[\s\S]*?<\/think>\s*/g, '').trim();
	}

	private buildChatUrl(baseUrl: string): string {
		const normalized = baseUrl.trim().replace(/\/+$/, '');
		if (normalized.endsWith('/chat/completions')) {
			return normalized;
		}
		if (normalized.endsWith('/v1')) {
			return `${normalized}/chat/completions`;
		}
		return `${normalized}/v1/chat/completions`;
	}
}
