import { MentionHandler } from '../handlers/mention.handler';
import { GiftHandler } from '../handlers/gift.handler';
import { LikeHandler } from '../handlers/like.handler';
import { WelcomeHandler } from '../handlers/welcome.handler';
import { ChatObserver } from '../observers/chat.observer';
import { EnterObserver } from '../observers/enter.observer';
import { GiftObserver } from '../observers/gift.observer';
import { HighLevelObserver } from '../observers/high-level.observer';
import { LikeObserver } from '../observers/like.observer';
import { CHATROOM_SELECTOR } from '../platform/douyin/selectors';
import { AIService } from '../services/ai.service';
import { ChatService } from '../services/chat.service';
import { ReplyService } from '../services/reply.service';
import { Module } from '../shared/modules';
import type { BotEvents } from '../types/event';
import { log } from '../utils/logger';
import { waitForElement } from '../utils/wait';
import { saveConfigKey, subscribeConfig } from '../config/store';
import type { IConfig } from '../config/types';
import { CooldownService } from './cooldown.service';
import { EventBus } from './event-bus';

export class Bot {
	private readonly eventBus = new EventBus<BotEvents>();
	private readonly cooldownService = new CooldownService();
	private readonly aiService = new AIService();
	private readonly chatService = new ChatService();
	private readonly replyService = new ReplyService();
	private readonly welcomeHandler = new WelcomeHandler(
		this.cooldownService,
		this.aiService,
		this.chatService,
		this.replyService,
	);
	private readonly likeHandler = new LikeHandler(
		this.cooldownService,
		this.aiService,
		this.chatService,
		this.replyService,
	);
	private readonly mentionHandler = new MentionHandler(
		this.aiService,
		this.chatService,
		this.replyService,
	);
	private readonly giftHandler = new GiftHandler(
		this.cooldownService,
		this.aiService,
		this.chatService,
		this.replyService,
	);
	private readonly enterObserver = new EnterObserver();
	private readonly highLevelObserver = new HighLevelObserver();
	private readonly likeObserver = new LikeObserver();
	private readonly chatObserver = new ChatObserver();
	private readonly giftObserver = new GiftObserver();
	private readonly activeObservers = new Set<string>();

	private isStarted = false;
	private unsubscribeConfig?: () => void;

	public constructor() {
		this.eventBus.on('enter', (event) => {
			void this.welcomeHandler.handleEnter(event);
		});
		this.eventBus.on('highLevelEnter', (event) => {
			void this.welcomeHandler.handleHighLevelEnter(event);
		});
		this.eventBus.on('like', (event) => {
			void this.likeHandler.handle(event);
		});
		this.eventBus.on('mention', (event) => {
			void this.mentionHandler.handle(event);
		});
		this.eventBus.on('gift', (event) => {
			void this.giftHandler.handle(event);
		});
	}

	public async init(): Promise<void> {
		const chatroom = await waitForElement(CHATROOM_SELECTOR);
		if (!chatroom) {
			log.error(Module.CORE, '等待聊天室加载超时');
			return;
		}

		saveConfigKey('enabled', false);
		this.unsubscribeConfig = subscribeConfig((cfg) => {
			this.applyConfig(cfg);
		});
	}

	public destroy(): void {
		this.stop();
		this.unsubscribeConfig?.();
		this.unsubscribeConfig = undefined;
	}

	private applyConfig(cfg: IConfig): void {
		if (!cfg.enabled) {
			if (this.isStarted) {
				this.stop();
			}
			return;
		}

		if (!this.isStarted) {
			this.start();
		}

		this.syncModuleObservers(cfg);
	}

	private start(): void {
		if (this.isStarted) {
			return;
		}

		this.isStarted = true;
		log.info(Module.CORE, '脚本总开关已开启，开始监听直播间事件');
	}

	private stop(): void {
		if (!this.isStarted) {
			this.disconnectAllObservers();
			return;
		}

		this.isStarted = false;
		this.disconnectAllObservers();
		log.info(Module.CORE, '脚本总开关已关闭，已停止所有直播间监听');
	}

	private syncModuleObservers(cfg: IConfig): void {
		this.updateObserver(
			'enter',
			cfg.welcomeMessage,
			() => this.enterObserver.observe((event) => this.eventBus.emit(event.type, event)),
			() => this.enterObserver.disconnect(),
		);
		this.updateObserver(
			'highLevelEnter',
			cfg.highLevelUserWelcomeMessage,
			() => this.highLevelObserver.observe((event) => this.eventBus.emit(event.type, event)),
			() => this.highLevelObserver.disconnect(),
		);
		this.updateObserver(
			'like',
			cfg.thankLikeMessage,
			() => this.likeObserver.observe((event) => this.eventBus.emit(event.type, event)),
			() => this.likeObserver.disconnect(),
		);
		this.updateObserver(
			'mention',
			cfg.mentionReply,
			() => this.chatObserver.observe((event) => this.eventBus.emit(event.type, event)),
			() => this.chatObserver.disconnect(),
		);
		this.updateObserver(
			'gift',
			cfg.thankGiftMessage,
			() => this.giftObserver.observe((event) => this.eventBus.emit(event.type, event)),
			() => this.giftObserver.disconnect(),
		);
	}

	private updateObserver(
		key: string,
		enabled: boolean,
		start: () => void,
		stop: () => void,
	): void {
		const active = this.activeObservers.has(key);
		if (enabled && !active) {
			start();
			this.activeObservers.add(key);
			return;
		}

		if (!enabled && active) {
			stop();
			this.activeObservers.delete(key);
		}
	}

	private disconnectAllObservers(): void {
		this.enterObserver.disconnect();
		this.highLevelObserver.disconnect();
		this.likeObserver.disconnect();
		this.chatObserver.disconnect();
		this.giftObserver.disconnect();
		this.activeObservers.clear();
	}
}
