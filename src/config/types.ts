import type { AiApiType, AiThinkingLevel } from '../types/ai';

export interface IConfig {
	debugMode: boolean;
	aiEnabled: boolean;
	aiApiType: AiApiType;
	aiModel: string;
	aiApiUrl: string;
	aiApiKey: string;
	aiPersonality: string;
	/** 隐藏字段：AI 思考降级探测得到的最低可用思考配置，仅逻辑使用 */
	aiThinkingLevel: AiThinkingLevel;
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
	aiApiType: AiApiType;
	aiModel: string;
	aiApiUrl: string;
	aiApiKey: string;
	aiThinkingLevel: AiThinkingLevel;
}
