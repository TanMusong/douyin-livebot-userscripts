import type { IConfig } from './types';

export type ConfigFieldType = 'boolean' | 'string' | 'number';

export interface FieldSchema {
  key: keyof IConfig;
  type: ConfigFieldType;
  label: string;
  description?: string;
  min?: number;
  max?: number;
  step?: number;
}

export interface CategorySchema {
  id: string;
  label: string;
  fields: FieldSchema[];
}

// Organize existing config keys into categories and provide metadata for UI
export const configSchema: CategorySchema[] = [
  {
    id: 'general',
    label: '常规',
    fields: [
      { key: 'enabled', type: 'boolean', label: '总开关' },
      { key: 'robotName', type: 'string', label: '机器人名称' },
      { key: 'aiEnabled', type: 'boolean', label: '启用 AI' },
      { key: 'aiModel', type: 'string', label: 'AI 模型' },
      { key: 'aiApiUrl', type: 'string', label: 'AI 接口地址' },
      { key: 'aiApiKey', type: 'string', label: 'AI API Key' },
      { key: 'aiChat', type: 'boolean', label: '启用 AI 聊天' },
    ],
  },
  {
    id: 'messages',
    label: '消息',
    fields: [
      { key: 'welcomeMessage', type: 'boolean', label: '欢迎信息' },
      { key: 'highLevelUserWelcomeMessage', type: 'boolean', label: '高层用户欢迎' },
      { key: 'thankLikeMessage', type: 'boolean', label: '感谢点赞' },
      { key: 'mentionReply', type: 'boolean', label: '@ 回复' },
      { key: 'thankGiftMessage', type: 'boolean', label: '感谢礼物' },
      { key: 'welcomeMessageCooldown', type: 'number', label: '欢迎冷却 (ms)', min: 0, max: 600000, step: 1000 },
      { key: 'highLevelUserWelcomeMessageCooldown', type: 'number', label: '高层欢迎冷却 (ms)', min: 0, max: 600000, step: 1000 },
      { key: 'thankLikeMessageCooldown', type: 'number', label: '点赞感谢冷却 (ms)', min: 0, max: 600000, step: 1000 },
      { key: 'thankGiftMessageCooldown', type: 'number', label: '礼物感谢冷却 (ms)', min: 0, max: 600000, step: 1000 },
    ],
  },
];
