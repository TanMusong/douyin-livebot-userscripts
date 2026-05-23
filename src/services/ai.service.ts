import { GM_xmlhttpRequest } from '$';
import type { AIChatPreset } from '../config/types';
import { loadConfig } from '../config/store';
import { Module } from '../shared/modules';
import type { OpenAIChatRequest, OpenAIChatResponse } from '../types/ai';
import { log } from '../utils/logger';

export class AIService {
	public constructor() {}

	public async chat(preset: AIChatPreset, module: Module): Promise<string> {
		const cfg = loadConfig();
		if (!cfg.aiApiUrl || !cfg.aiApiKey || !cfg.aiModel) {
			log.warn(module, 'AI配置未完成，跳过AI调用');
			throw new Error('AI配置未完成');
		}

		const requestBody: OpenAIChatRequest = {
			model: cfg.aiModel,
			messages: [
				{ role: 'system', content: preset.systemPrompt },
				{ role: 'user', content: preset.userPrompt },
			],
			temperature: preset.temperature ?? 0.7,
			top_p: preset.topP ?? 1,
			frequency_penalty: preset.frequencyPenalty ?? 0,
			presence_penalty: preset.presencePenalty ?? 0,
			max_completion_tokens: preset.maxTokens ?? 80,
		};

		return new Promise<string>((resolve, reject) => {
			GM_xmlhttpRequest({
				method: 'POST',
				url: cfg.aiApiUrl,
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${cfg.aiApiKey}`,
				},
				data: JSON.stringify(requestBody),
				onload: (response): void => {
					try {
						const data = JSON.parse(response.responseText) as OpenAIChatResponse;
						const content = data?.choices?.[0]?.message?.content;
						if (content) {
							resolve(content.trim());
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
}
