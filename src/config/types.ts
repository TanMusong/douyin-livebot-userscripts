export interface IConfig {
	enabled: boolean;
	debugMode: boolean;
	robotName: string;
	streamerName: string;
	aiEnabled: boolean;
	aiModel: string;
	aiApiUrl: string;
	aiApiKey: string;
	aiPersonality: string;
	roomUrl: string;
	nonAiReplies: NonAiReplyConfig;
	welcomeMessage: boolean;
	welcomeMessageCooldown: number;
	highLevelUserWelcomeMessage: boolean;
	highLevelUserWelcomeMessageCooldown: number;
	thankLikeMessage: boolean;
	thankLikeMessageCooldown: number;
	likeEmojiPool: string;
	mentionReply: boolean;
	mentionContext: boolean;
	thankGiftMessage: boolean;
	thankGiftMessageCooldown: number;
	welcomeEmojiPool: string;
	highLevelWelcomeEmojiPool: string;
	giftEmojiPool: string;
}

export interface NonAiReplyConfig {
	welcome: string;
	highLevelWelcome: string;
	like: string;
	gift: string;
	mention: string;
}

export interface AIChatPreset {
	systemPrompt: string
	userPrompt: string
	temperature?: number
	maxTokens?: number
	topP?: number
	frequencyPenalty?: number
	presencePenalty?: number
}

export interface AIConfigSnapshot {
	aiEnabled: boolean;
	aiModel: string;
	aiApiUrl: string;
	aiApiKey: string;
}
