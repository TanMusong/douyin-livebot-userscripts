export interface IConfig {
	enabled: boolean;
	robotName: string;
	aiEnabled: boolean;
	aiModel: string;
	aiApiUrl: string;
	aiApiKey: string;
	nonAiReplies: NonAiReplyConfig;
	welcomeMessage: boolean;
	welcomeMessageCooldown: number;
	highLevelUserWelcomeMessage: boolean;
	highLevelUserWelcomeMessageCooldown: number;
	thankLikeMessage: boolean;
	thankLikeMessageCooldown: number;
	mentionReply: boolean;
	aiChat: boolean;
	thankGiftMessage: boolean;
	thankGiftMessageCooldown: number;
}

export interface NonAiReplyConfig {
	welcome: string;
	highLevelWelcome: string;
	like: string;
	gift: string;
	mention: string;
}

export interface IStreamerInfo {
	name: string;
	type: string;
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
