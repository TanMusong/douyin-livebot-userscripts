export interface IConfig {
	robotName: string;
	aiEnabled: boolean;
	aiModel: string;
	aiApiUrl: string;
	aiApiKey: string;
	welcomeMessage: boolean;
	welcomeMessageCooldown: number;
	highLevelUserWelcomeMessage: boolean;
	highLevelUserWelcomeMessageCooldown: number;
	thankLikeMessage: boolean;
	thankLikeMessageCooldown: number;
	aiChat: boolean;
	thankGiftMessage: boolean;
	thankGiftMessageCooldown: number;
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