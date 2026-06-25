import { buildAtPrompt } from '../ai/prompt-builder';
import { loadConfig } from '../config/store';
import { loadIdentity } from '../platform/douyin/identity';
import { AIService } from '../services/ai.service';
import { ChatService } from '../services/chat.service';
import { Module } from '../shared/modules';
import type { BotMentionEvent } from '../types/chat';
import { log } from '../utils/logger';

const MAX_CONTEXT_CHARS = 1000;

export class MentionHandler {
	private readonly contextMap = new Map<string, string[]>();

	public constructor(
		private readonly aiService: AIService,
		private readonly chatService: ChatService,
	) { }

	public async handle(event: BotMentionEvent): Promise<void> {
		const cfg = loadConfig();
		if (!cfg.mentionReply || !cfg.aiEnabled) {
			return;
		}

		try {
			const context = cfg.mentionContext ? this.getContext(event.username) : undefined;
			const preset = buildAtPrompt(event.username, event.message, cfg.aiPersonality, loadIdentity().streamerName, context);
			const reply = await this.aiService.chat(preset, Module.CHAT);

			if (cfg.mentionContext) {
				this.appendContext(event.username, event.message, reply);
			}

			await this.chatService.send(reply, Module.CHAT);
		} catch (error) {
			log.error(Module.CHAT, 'AI聊天消息回复生成失败', error);
		}
	}

	private getContext(username: string): string | undefined {
		const sentences = this.contextMap.get(username);
		if (!sentences?.length) {
			return undefined;
		}
		return sentences.join('');
	}

	private appendContext(username: string, userMessage: string, reply: string): void {
		let sentences = this.contextMap.get(username);
		if (!sentences) {
			sentences = [];
			this.contextMap.set(username, sentences);
		}

		sentences.push(`用户：${userMessage}\n助手：${reply}\n`);

		let totalChars = sentences.reduce((sum, s) => sum + s.length, 0);
		while (totalChars > MAX_CONTEXT_CHARS && sentences.length > 1) {
			const removed = sentences.shift()!;
			totalChars -= removed.length;
		}
	}
}
