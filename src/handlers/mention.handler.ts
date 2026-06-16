import { buildAtPrompt } from '../ai/prompt-builder';
import { loadConfig } from '../config/store';
import { AIService } from '../services/ai.service';
import { ChatService } from '../services/chat.service';
import { Module } from '../shared/modules';
import type { BotMentionEvent } from '../types/chat';
import { log } from '../utils/logger';

export class MentionHandler {
	public constructor(
		private readonly aiService: AIService,
		private readonly chatService: ChatService,
	) { }

	public async handle(event: BotMentionEvent): Promise<void> {
		const cfg = loadConfig();
		if (!cfg.mentionReply) {
			return;
		}
		if (!cfg.aiEnabled) {
			return;
		}

		try {
			const preset = buildAtPrompt(event.username, event.message, cfg.aiPersonality, cfg.streamerName);
			const reply = await this.aiService.chat(preset, Module.CHAT);
			await this.chatService.send(reply, Module.CHAT);
		} catch (error) {
			log.error(Module.CHAT, 'AI聊天消息回复生成失败', error);
		}
	}
}
