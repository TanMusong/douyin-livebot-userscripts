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

	public constructor() {
		this.eventBus.on('enter', this.welcomeHandler.handleEnter.bind(this.welcomeHandler));
		this.eventBus.on('highLevelEnter', this.welcomeHandler.handleHighLevelEnter.bind(this.welcomeHandler));
		this.eventBus.on('like', this.likeHandler.handle.bind(this.likeHandler));
		this.eventBus.on('mention', this.mentionHandler.handle.bind(this.mentionHandler));
		this.eventBus.on('gift', this.giftHandler.handle.bind(this.giftHandler));
	}

	public async init(): Promise<void> {
		const chatroom = await waitForElement(CHATROOM_SELECTOR);
		if (!chatroom) {
			log.error(Module.CORE, '等待聊天室加载超时');
			return;
		}

		this.enterObserver.observe((event) => this.eventBus.emit(event.type, event));
		this.highLevelObserver.observe((event) => this.eventBus.emit(event.type, event));
		this.likeObserver.observe((event) => this.eventBus.emit(event.type, event));
		this.chatObserver.observe((event) => this.eventBus.emit(event.type, event));
		this.giftObserver.observe((event) => this.eventBus.emit(event.type, event));
	}
}
