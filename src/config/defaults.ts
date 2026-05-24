import type { IConfig, IStreamerInfo } from './types';

const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};

export const config: IConfig = {
	enabled: false,
	robotName: env.VITE_LIVEBOT_ROBOT_NAME ?? 'LiveBot',
	aiEnabled: false,
	aiModel: env.VITE_LIVEBOT_AI_MODEL ?? '',
	aiApiUrl: env.VITE_LIVEBOT_AI_API_URL ?? '',
	aiApiKey: env.VITE_LIVEBOT_AI_API_KEY ?? '',
	nonAiReplies: {
		welcome: '欢迎 {username} 进入直播间{emoji}',
		highLevelWelcome: '欢迎 {username} 进入直播间{emoji}',
		like: '感谢 {username} 的点赞{emoji}',
		gift: '感谢 {username} 送出的 {count} 个 {gift}{emoji}',
		mention: '@{username} 我已经收到你的消息啦',
	},
	welcomeMessage: false,
	highLevelUserWelcomeMessage: false,
	thankLikeMessage: false,
	mentionReply: false,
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
