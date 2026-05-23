import { buildLikePrompt } from '../ai/prompt-builder';
import { loadConfig } from '../config/store';
import { CooldownService } from '../core/cooldown.service';
import { AIService } from '../services/ai.service';
import { ChatService } from '../services/chat.service';
import { Module } from '../shared/modules';
import type { BotLikeEvent } from '../types/chat';
import { getRandomEmoji, likeEmojis } from '../utils/emoji';
import { log } from '../utils/logger';

export class LikeHandler {
	public constructor(
		private readonly cooldownService: CooldownService,
		private readonly aiService: AIService,
		private readonly chatService: ChatService,
	) { }

	public async handle(event: BotLikeEvent): Promise<void> {
		const cfg = loadConfig();
		if (!cfg.thankLikeMessage) return;
		const remaining = this.cooldownService.check(Module.LIKE, event.username, cfg.thankLikeMessageCooldown);
		if (remaining > 0) {
			log.trace(Module.LIKE, `用户 ${event.username} 冷却剩余${remaining.toFixed(2)}秒，忽略本次点赞消息`);
			return;
		}
		if (cfg.aiEnabled) {
			await this.sendAiLike(event.username);
			return;
		}
		await this.chatService.send(`感谢 ${event.username} 的点赞${getRandomEmoji(likeEmojis)}`, Module.LIKE);
	}

	private async sendAiLike(username: string): Promise<void> {
		const preset = buildLikePrompt(username);

		try {
			const reply = await this.aiService.chat(preset, Module.LIKE);
			await this.chatService.send(reply, Module.LIKE);
		} catch (error) {
			log.error(Module.LIKE, 'AI点赞消息回复生成失败', error);
		}
	}
}
