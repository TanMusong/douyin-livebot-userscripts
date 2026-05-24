import { buildAtPrompt } from '../ai/prompt-builder';
import { loadConfig } from '../config/store';
import { AIService } from '../services/ai.service';
import { ChatService } from '../services/chat.service';
import { ReplyService } from '../services/reply.service';
import { Module } from '../shared/modules';
import type { BotMentionEvent } from '../types/chat';
import { log } from '../utils/logger';

export class MentionHandler {
	public constructor(
		private readonly aiService: AIService,
		private readonly chatService: ChatService,
		private readonly replyService: ReplyService,
	) { }

	public async handle(event: BotMentionEvent): Promise<void> {
		const cfg = loadConfig();
		if (!cfg.mentionReply) {
			return;
		}
		if (!cfg.aiChat) {
			await this.chatService.send(this.replyService.buildMention(event.username, cfg), Module.CHAT);
			return;
		}

		try {
			const preset = buildAtPrompt(event.username, event.message);
			const reply = await this.aiService.chat(preset, Module.CHAT);
			await this.chatService.send(reply, Module.CHAT);
		} catch (error) {
			log.error(Module.CHAT, 'AI聊天消息回复生成失败', error);
		}
	}
}
