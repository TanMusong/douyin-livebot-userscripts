import { MentionHandler } from '../handlers/mention.handler';
import { AdminHandler } from '../handlers/admin.handler';
import { GiftHandler } from '../handlers/gift.handler';
import { LikeHandler } from '../handlers/like.handler';
import { WelcomeHandler } from '../handlers/welcome.handler';
import { ChatObserver } from '../observers/chat.observer';
import { EnterObserver } from '../observers/enter.observer';
import { GiftObserver } from '../observers/gift.observer';
import { HighLevelObserver } from '../observers/high-level.observer';
import { LikeObserver } from '../observers/like.observer';
import { CHATROOM_SELECTOR } from '../platform/douyin/selectors';
import { resolveDouyinIdentity, waitForRobotName, waitForStreamerName, getRoomId, saveIdentity } from '../platform/douyin/identity';
import { AIService } from '../services/ai.service';
import { ChatService } from '../services/chat.service';
import { ReplyService } from '../services/reply.service';
import { Module } from '../shared/modules';
import type { BotEvents } from '../types/event';
import { log } from '../utils/logger';
import { waitForElement } from '../utils/wait';
import { ensureStreamerConfig, saveConfigPartial, saveStreamerConfig, setRuntimeEnabled, isRuntimeEnabled, subscribeConfig, updateStreamerDisplayName } from '../config/store';
import { loadIdentity } from '../platform/douyin/identity';
import type { IConfig } from '../config/types';
import { CooldownService } from './cooldown.service';
import { EventBus } from './event-bus';
import { PromptOverlay } from '../ui/prompt-overlay';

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
	);
	private readonly adminHandler = new AdminHandler(
		this.chatService,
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
	private liveEndObserver: MutationObserver | null = null;
	private liveEndDetected = false;

	private isStarted = false;
	private hasRequestedAiPermission = false;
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
		this.eventBus.on('chatMessage', (event) => {
			void this.adminHandler.handle(event);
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
		this.syncIdentityFromPage();
		void this.syncStreamerNameAsync();
		void this.syncRobotNameAsync();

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
		if (!isRuntimeEnabled()) {
			if (this.isStarted) {
				this.stop();
			}
			return;
		}

		if (!this.isStarted) {
			this.start();
		}

		const roomId = getRoomId();
		if (roomId) {
			ensureStreamerConfig(roomId);
			const roomUrl = `https://live.douyin.com/${roomId}`;
			if (roomUrl !== 'https://live.douyin.com/') {
				saveStreamerConfig(roomId, { roomUrl });
			}
		}

		void this.tryAiPermissionWarmup(cfg);

		this.syncModuleObservers(cfg);
	}

	private start(): void {
		if (this.isStarted) {
			return;
		}

		this.isStarted = true;
		this.hasRequestedAiPermission = false;
		this.liveEndDetected = false;
		this.startLiveEndObserver();
		log.info(Module.CORE, '脚本总开关已开启，开始监听直播间事件');
	}

	private stop(): void {
		if (!this.isStarted) {
			this.disconnectAllObservers();
			this.stopLiveEndObserver();
			return;
		}

		this.isStarted = false;
		this.disconnectAllObservers();
		this.stopLiveEndObserver();
		log.info(Module.CORE, '脚本总开关已关闭，已停止所有直播间监听');
	}

	private syncModuleObservers(cfg: IConfig): void {
		if (!isRuntimeEnabled()) {
			this.disconnectAllObservers();
			return;
		}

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
			'admin',
			true,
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

	private startLiveEndObserver(): void {
		if (this.liveEndObserver) {
			return;
		}

		const checkForLiveEnd = (): void => {
			if (this.liveEndDetected) {
				return;
			}
			const text = document.body.textContent ?? '';
			if (!text.includes('直播已结束')) {
				return;
			}
			this.liveEndDetected = true;
			setRuntimeEnabled(false);
			void PromptOverlay.shared().alert('直播已结束，机器人已自动暂停。', {
				title: '直播结束',
				confirmText: '知道了',
			});
		};

		this.liveEndObserver = new MutationObserver(checkForLiveEnd);
		this.liveEndObserver.observe(document.body, {
			childList: true,
			subtree: true,
			characterData: true,
		});

		checkForLiveEnd();
	}

	private stopLiveEndObserver(): void {
		if (!this.liveEndObserver) {
			return;
		}
		this.liveEndObserver.disconnect();
		this.liveEndObserver = null;
		this.liveEndDetected = false;
	}

	private syncIdentityFromPage(): void {
		const identity = resolveDouyinIdentity();
		const roomId = getRoomId();
		if (roomId) {
			saveConfigPartial({ roomUrl: `https://live.douyin.com/${roomId}` });
		}
		saveIdentity({
			robotName: identity.robotName || loadIdentity().robotName,
			streamerName: identity.streamerName ?? '',
		});
	}

	private async syncRobotNameAsync(): Promise<void> {
		const robotName = await waitForRobotName();
		saveIdentity({ robotName });
	}

	private async syncStreamerNameAsync(): Promise<void> {
		const streamerName = await waitForStreamerName();
		if (!streamerName) {
			return;
		}
		saveIdentity({ streamerName });
		const roomId = getRoomId();
		if (roomId) {
			updateStreamerDisplayName(roomId, streamerName);
		}
	}

	private async tryAiPermissionWarmup(cfg: IConfig): Promise<void> {
		if (this.hasRequestedAiPermission) {
			return;
		}
		if (!cfg.aiEnabled || !cfg.aiApiUrl || !cfg.aiApiKey || !cfg.aiModel) {
			return;
		}
		this.hasRequestedAiPermission = true;
		try {
			await this.aiService.testChat({
				aiEnabled: cfg.aiEnabled,
				aiModel: cfg.aiModel,
				aiApiUrl: cfg.aiApiUrl,
				aiApiKey: cfg.aiApiKey,
			});
			log.info(Module.CORE, 'AI权限预热测试通过');
		} catch (error) {
			log.warn(Module.CORE, 'AI权限预热测试失败', error);
			setRuntimeEnabled(false);
			const message = error instanceof Error ? error.message : String(error);
			void PromptOverlay.shared().alert(`AI 连接测试未通过，机器人已暂停。\n\n错误信息：${message}`, {
				title: 'AI 测试失败',
				confirmText: '知道了',
			});
		}
	}
}
