import type { IConfig, IStreamerInfo } from './types';

export const config: IConfig = {
	robotName: '小助理',
	aiEnabled: true,
	aiModel: 'gpt-5.4-mini',//'gemini-3.1-pro-preview',
	aiApiUrl: 'https://hongmacc.com/v1/chat/completions',
	aiApiKey: 'sk-hongmacc-de9cf38ee81740a2979ee85a37f7fa17',
	welcomeMessage: false,
	highLevelUserWelcomeMessage: true,
	thankLikeMessage: true,
	aiChat: true,
	thankGiftMessage: true,
	welcomeMessageCooldown: 60000,
	highLevelUserWelcomeMessageCooldown: 60000,
	thankLikeMessageCooldown: 60000,
	thankGiftMessageCooldown: 60000,
};

export const StreamerInfo: IStreamerInfo = {
	name: '小红帽',
	type: '聊天主播',
};
