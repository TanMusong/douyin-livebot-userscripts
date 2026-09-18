export interface BotGiftEvent {
	type: 'gift';
	username: string;
	gift: string;
	count: number;
}

export interface BotLikeEvent {
	type: 'like';
	username: string;
}

export interface BotEnterEvent {
	type: 'enter';
	username: string;
}

export interface BotHighLevelEnterEvent {
	type: 'highLevelEnter';
	username: string;
}

export interface BotMentionEvent {
	type: 'mention';
	username: string;
	message: string;
}

export interface BotNotificationEvent {
	type: 'notification';
	username: string;
	message: string;
}

export interface BotChatMessageEvent {
	type: 'chatMessage';
	username: string;
	message: string;
}

export type BotChatEvent = BotMentionEvent | BotNotificationEvent | BotChatMessageEvent;

export type BotEvent =
	| BotGiftEvent
	| BotChatEvent
	| BotLikeEvent
	| BotEnterEvent
	| BotHighLevelEnterEvent;
