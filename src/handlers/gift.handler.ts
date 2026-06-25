import { buildGiftPrompt } from '../ai/prompt-builder';
import { loadConfig } from '../config/store';
import { loadIdentity } from '../platform/douyin/identity';
import { CooldownService } from '../core/cooldown.service';
import { AIService } from '../services/ai.service';
import { ChatService } from '../services/chat.service';
import { ReplyService } from '../services/reply.service';
import { Module } from '../shared/modules';
import type { BotGiftEvent } from '../types/chat';
import { log } from '../utils/logger';

export class GiftHandler {
	public constructor(
		private readonly cooldownService: CooldownService,
		private readonly aiService: AIService,
		private readonly chatService: ChatService,
		private readonly replyService: ReplyService,
	) { }

	public async handle(event: BotGiftEvent): Promise<void> {
		const cfg = loadConfig();
		if (!cfg.thankGiftMessage) return;
		const remaining = this.cooldownService.check(Module.GIFT, event.username, cfg.thankGiftMessageCooldown, event.gift);
		if (remaining > 0) {
			log.trace(Module.GIFT, `用户 ${event.username} 礼物 ${event.gift} 冷却剩余${remaining.toFixed(2)}秒，忽略本次礼物消息`);
			return;
		}
		if (cfg.aiEnabled) {
			await this.sendAiThankGift(event.username, event.gift, event.count);
			return;
		}
		await this.chatService.send(this.replyService.buildGift(event.username, event.gift, event.count, cfg), Module.GIFT);
	}

	private async sendAiThankGift(username: string, gift: string, count: number): Promise<void> {
		const cfg = loadConfig();
		const prompt = buildGiftPrompt(username, gift, count, cfg.aiPersonality, loadIdentity().streamerName);

		try {
			const reply = await this.aiService.chat(prompt, Module.GIFT);
			await this.chatService.send(reply, Module.GIFT);
		} catch (error) {
			log.error(Module.GIFT, 'AI礼物消息回复生成失败', error);
		}
	}
}
