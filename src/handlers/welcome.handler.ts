import { loadConfig } from '../config/store';
import { loadIdentity } from '../platform/douyin/identity';
import type { BotEnterEvent, BotHighLevelEnterEvent } from '../types/chat';
import { buildWelcomePrompt } from '../ai/prompt-builder';
import { CooldownService } from '../core/cooldown.service';
import { AIService } from '../services/ai.service';
import { ChatService } from '../services/chat.service';
import { ReplyService } from '../services/reply.service';
import { log } from '../utils/logger';
import { Module } from '../shared/modules';

export class WelcomeHandler {

  private recentWelcomeReplies: string[] = [];

  public constructor(
    private readonly cooldownService: CooldownService,
    private readonly aiService: AIService,
    private readonly chatService: ChatService,
    private readonly replyService: ReplyService,
  ) { }

  public async handleEnter(event: BotEnterEvent): Promise<void> {
    const cfg = loadConfig();
    if (!cfg.welcomeMessage) return;
    const remaining = this.cooldownService.check(Module.ENTER, event.username, cfg.welcomeMessageCooldown);
    if (remaining > 0) {
      log.trace(Module.ENTER, `用户 ${event.username} 冷却剩余${remaining.toFixed(2)}秒, 忽略本次进入消息`);
      return;
    }

    if (cfg.aiEnabled) {
      await this.sendAiWelcome(event.username, 'guest');
      return;
    }

    await this.chatService.send(this.replyService.buildWelcome(event.username, cfg), Module.ENTER);
  }

  public async handleHighLevelEnter(event: BotHighLevelEnterEvent): Promise<void> {
    const cfg = loadConfig();
    if (!cfg.highLevelUserWelcomeMessage) return;
    const remaining = this.cooldownService.check(Module.ENTER, event.username, cfg.highLevelUserWelcomeMessageCooldown);
    if (remaining > 0) {
      log.trace(Module.ENTER, `用户 ${event.username} 冷却剩余${remaining.toFixed(2)}秒, 忽略本次进入消息`);
      return;
    }
    if (cfg.aiEnabled) {
      await this.sendAiWelcome(event.username, 'fans');
      return;
    }
    await this.chatService.send(this.replyService.buildHighLevelWelcome(event.username, cfg), Module.ENTER);
  }

  private async sendAiWelcome(username: string, type: 'fans' | 'guest'): Promise<void> {
    const cfg = loadConfig();
    const prompt = buildWelcomePrompt(username, type, this.recentWelcomeReplies, cfg.aiPersonality, loadIdentity().streamerName);
    try {
      const reply = await this.aiService.chat(prompt, Module.ENTER);
      this.recentWelcomeReplies.push(reply);
      this.recentWelcomeReplies = this.recentWelcomeReplies.slice(-5);
      await this.chatService.send(reply, Module.ENTER);
    } catch (error) {
      log.error(Module.ENTER, 'AI进入消息回复生成失败', error);
    }
  }
}
