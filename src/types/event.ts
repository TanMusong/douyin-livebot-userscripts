import type {
	BotChatMessageEvent,
	BotEnterEvent,
	BotGiftEvent,
	BotHighLevelEnterEvent,
	BotLikeEvent,
	BotMentionEvent,
	BotNotificationEvent,
} from './chat';

export interface BotEvents {
	enter: BotEnterEvent;
	highLevelEnter: BotHighLevelEnterEvent;
	like: BotLikeEvent;
	mention: BotMentionEvent;
	chatMessage: BotChatMessageEvent;
	gift: BotGiftEvent;
	notification: BotNotificationEvent;
}
