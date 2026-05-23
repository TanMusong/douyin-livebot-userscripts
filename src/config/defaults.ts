import type { IConfig, IStreamerInfo } from './types';

const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};

export const config: IConfig = {
	robotName: env.VITE_LIVEBOT_ROBOT_NAME ?? 'LiveBot',
	aiEnabled: false,
	aiModel: env.VITE_LIVEBOT_AI_MODEL ?? '',
	aiApiUrl: env.VITE_LIVEBOT_AI_API_URL ?? '',
	aiApiKey: env.VITE_LIVEBOT_AI_API_KEY ?? '',
	welcomeMessage: false,
	highLevelUserWelcomeMessage: false,
	thankLikeMessage: false,
	aiChat: false,
	thankGiftMessage: false,
	welcomeMessageCooldown: 60000,
	highLevelUserWelcomeMessageCooldown: 60000,
	thankLikeMessageCooldown: 60000,
	thankGiftMessageCooldown: 60000,
};

export const StreamerInfo: IStreamerInfo = {
	name: env.VITE_LIVEBOT_STREAMER_NAME ?? '主播',
	type: env.VITE_LIVEBOT_STREAMER_TYPE ?? '直播',
};
