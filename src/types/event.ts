import type {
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
	gift: BotGiftEvent;
	notification: BotNotificationEvent;
}
