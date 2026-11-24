import type { IConfig, NonAiReplyConfig } from './types';

type PrimitiveFieldType = 'boolean' | 'string' | 'number' | 'select';
export type ConfigFieldType = PrimitiveFieldType | 'readonly';

type TopLevelConfigKey = keyof IConfig;
type NonAiReplyKey = keyof NonAiReplyConfig;
export type ConfigFieldKey = TopLevelConfigKey | `nonAiReplies.${NonAiReplyKey}`;

export interface FieldVisibleWhen {
	key: ConfigFieldKey;
	equals: string | number | boolean;
}

interface BaseFieldSchema {
	label: string;
	description?: string;
	visibleWhen?: FieldVisibleWhen;
}

export interface WritableFieldSchema extends BaseFieldSchema {
	key: ConfigFieldKey;
	type: PrimitiveFieldType;
	min?: number;
	max?: number;
	step?: number;
	displayUnit?: 'seconds';
	options?: Array<{ value: string; label: string }>;
}

export interface ReadonlyFieldSchema extends BaseFieldSchema {
	type: 'readonly';
	value: string;
}

export type FieldSchema = WritableFieldSchema | ReadonlyFieldSchema;

export interface SectionSchema {
	id: string;
	label: string;
	fields: FieldSchema[];
}

export interface CategorySchema {
	id: string;
	label: string;
	sections: SectionSchema[];
}

export const configSchema: CategorySchema[] = [
	{
		id: 'general',
		label: '常规',
		sections: [
			{
				id: 'runtime',
				label: '运行',
				fields: [
					{ key: 'debugMode', type: 'boolean', label: '调试模式', description: '开启时消息不会实际发送，仅用于测试' },
					{ type: 'readonly', label: '机器人名称', value: 'config:robotName' },
					{ type: 'readonly', label: '主播名称', value: 'config:streamerName' },
				],
			},
		],
	},
	{
		id: 'features',
		label: '功能',
		sections: [
			{
				id: 'welcome',
				label: '欢迎',
				fields: [
					{ key: 'welcomeMessage', type: 'boolean', label: '启用欢迎', description: '该功能可能造成消息频繁发送' },
					{
						key: 'welcomeMessageCooldown',
						type: 'number',
						label: '冷却时间(秒)',
						min: 10,
						max: 600,
						step: 1,
						displayUnit: 'seconds',
						visibleWhen: { key: 'welcomeMessage', equals: true },
					},
					{
						key: 'nonAiReplies.welcome',
						type: 'string',
						label: '消息文本',
						visibleWhen: { key: 'welcomeMessage', equals: true },
					},
					{
						key: 'welcomeEmojiPool',
						type: 'string',
						label: 'Emoji池',
						visibleWhen: { key: 'welcomeMessage', equals: true },
					},
				],
			},
			{
				id: 'high-level-welcome',
				label: '高等级欢迎',
				fields: [
					{ key: 'highLevelUserWelcomeMessage', type: 'boolean', label: '启用高等级欢迎' },
					{
						key: 'highLevelUserWelcomeMessageCooldown',
						type: 'number',
						label: '冷却时间(秒)',
						min: 10,
						max: 600,
						step: 1,
						displayUnit: 'seconds',
						visibleWhen: { key: 'highLevelUserWelcomeMessage', equals: true },
					},
					{
						key: 'nonAiReplies.highLevelWelcome',
						type: 'string',
						label: '消息文本',
						visibleWhen: { key: 'highLevelUserWelcomeMessage', equals: true },
					},
					{
						key: 'highLevelWelcomeEmojiPool',
						type: 'string',
						label: 'Emoji池',
						visibleWhen: { key: 'highLevelUserWelcomeMessage', equals: true },
					},
				],
			},
			{
				id: 'like',
				label: '点赞',
				fields: [
					{ key: 'thankLikeMessage', type: 'boolean', label: '启用点赞回复' },
					{
						key: 'thankLikeMessageCooldown',
						type: 'number',
						label: '冷却时间(秒)',
						min: 10,
						max: 600,
						step: 1,
						displayUnit: 'seconds',
						visibleWhen: { key: 'thankLikeMessage', equals: true },
					},
					{
						key: 'nonAiReplies.like',
						type: 'string',
						label: '消息文本',
						visibleWhen: { key: 'thankLikeMessage', equals: true },
					},
					{
						key: 'likeEmojiPool',
						type: 'string',
						label: 'Emoji池',
						visibleWhen: { key: 'thankLikeMessage', equals: true },
					},
				],
			},
			{
				id: 'gift',
				label: '礼物',
				fields: [
					{ key: 'thankGiftMessage', type: 'boolean', label: '启用礼物回复' },
					{
						key: 'thankGiftMessageCooldown',
						type: 'number',
						label: '冷却时间(秒)',
						min: 10,
						max: 600,
						step: 1,
						displayUnit: 'seconds',
						visibleWhen: { key: 'thankGiftMessage', equals: true },
					},
					{
						key: 'nonAiReplies.gift',
						type: 'string',
						label: '消息文本',
						visibleWhen: { key: 'thankGiftMessage', equals: true },
					},
					{
						key: 'giftEmojiPool',
						type: 'string',
						label: 'Emoji池',
						visibleWhen: { key: 'thankGiftMessage', equals: true },
					},
				],
			},
		],
	},
	{
		id: 'ai',
		label: 'AI',
		sections: [
			{
				id: 'provider',
				label: '模型配置',
				fields: [
					{ key: 'aiEnabled', type: 'boolean', label: '启用 AI' },
					{
						key: 'aiModel',
						type: 'string',
						label: 'AI 模型',
						description: '建议使用轻量模型，例如 gpt-5.4-mini、gpt-5.6-luna',
						visibleWhen: { key: 'aiEnabled', equals: true },
					},
					{
						key: 'aiApiType',
						type: 'select',
						label: 'AI 接口类型',
						visibleWhen: { key: 'aiEnabled', equals: true },
						options: [
							{ value: 'openai', label: 'OpenAI' },
							{ value: 'anthropic', label: 'Anthropic' },
						],
					},
					{
						key: 'aiApiUrl',
						type: 'string',
						label: 'AI 接口地址',
						description: 'OpenAI: https://api.openai.com/v1 ｜ Anthropic: https://api.anthropic.com',
						visibleWhen: { key: 'aiEnabled', equals: true },
					},
					{
						key: 'aiApiKey',
						type: 'string',
						label: 'AI API Key',
						visibleWhen: { key: 'aiEnabled', equals: true },
					},
					{
						key: 'aiPersonality',
						type: 'select',
						label: 'AI 性格',
						visibleWhen: { key: 'aiEnabled', equals: true },
						options: [
							{ value: 'friendly', label: '😊 友好' },
							{ value: 'enthusiastic', label: '🔥 热情' },
							{ value: 'lively', label: '⚡ 活泼' },
							{ value: 'humorous', label: '😄 幽默' },
							{ value: 'gentle', label: '🌸 温和' },
							{ value: 'hype', label: '🎉 气氛组' },
							{ value: 'highEQ', label: '✨ 高情商' },
							{ value: 'concise', label: '🎯 简洁' },
						],
					},
				],
			},
			{
				id: 'chat',
				label: '聊天',
				fields: [
					{
						key: 'mentionReply',
						type: 'boolean',
						label: '启用 @ 回复',
						visibleWhen: { key: 'aiEnabled', equals: true },
					},
					{
						key: 'mentionContext',
						type: 'boolean',
						label: '启用上下文',
						description: '保存用户对话上下文用于回复',
						visibleWhen: { key: 'mentionReply', equals: true },
					},
				],
			},
		],
	},
	{
		id: 'streamer-configs',
		label: '配置列表',
		sections: [
			{
				id: 'config-list',
				label: '配置列表',
				fields: [],
			},
		],
	},
	{
		id: 'about',
		label: '关于',
		sections: [
			{
				id: 'about-content',
				label: '关于',
				fields: [],
			},
		],
	},
];