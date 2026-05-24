import type { IConfig, NonAiReplyConfig } from './types';

type PrimitiveFieldType = 'boolean' | 'string' | 'number';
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
          { key: 'enabled', type: 'boolean', label: '总开关', description: '关闭后不监听直播间事件' },
          { key: 'robotName', type: 'string', label: '机器人名称' },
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
          { key: 'welcomeMessage', type: 'boolean', label: '启用欢迎' },
          {
            key: 'welcomeMessageCooldown',
            type: 'number',
            label: '冷却时间',
            min: 0,
            max: 600,
            step: 1,
            displayUnit: 'seconds',
            visibleWhen: { key: 'welcomeMessage', equals: true },
          },
          {
            key: 'nonAiReplies.welcome',
            type: 'string',
            label: 'AI关闭时回复',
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
            label: '冷却时间',
            min: 0,
            max: 600,
            step: 1,
            displayUnit: 'seconds',
            visibleWhen: { key: 'highLevelUserWelcomeMessage', equals: true },
          },
          {
            key: 'nonAiReplies.highLevelWelcome',
            type: 'string',
            label: 'AI关闭时回复',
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
            label: '冷却时间',
            min: 0,
            max: 600,
            step: 1,
            displayUnit: 'seconds',
            visibleWhen: { key: 'thankLikeMessage', equals: true },
          },
          {
            key: 'nonAiReplies.like',
            type: 'string',
            label: 'AI关闭时回复',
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
            label: '冷却时间',
            min: 0,
            max: 600,
            step: 1,
            displayUnit: 'seconds',
            visibleWhen: { key: 'thankGiftMessage', equals: true },
          },
          {
            key: 'nonAiReplies.gift',
            type: 'string',
            label: 'AI关闭时回复',
            visibleWhen: { key: 'thankGiftMessage', equals: true },
          },
        ],
      },
      {
        id: 'mention',
        label: '@ 回复',
        fields: [
          { key: 'mentionReply', type: 'boolean', label: '启用 @ 回复' },
          {
            key: 'aiChat',
            type: 'boolean',
            label: '使用 AI 回复',
            visibleWhen: { key: 'mentionReply', equals: true },
          },
          {
            key: 'nonAiReplies.mention',
            type: 'string',
            label: 'AI关闭时回复',
            visibleWhen: { key: 'mentionReply', equals: true },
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
            visibleWhen: { key: 'aiEnabled', equals: true },
          },
          {
            key: 'aiApiUrl',
            type: 'string',
            label: 'AI 接口地址',
            visibleWhen: { key: 'aiEnabled', equals: true },
          },
          {
            key: 'aiApiKey',
            type: 'string',
            label: 'AI API Key',
            visibleWhen: { key: 'aiEnabled', equals: true },
          },
        ],
      },
    ],
  },
  {
    id: 'about',
    label: '关于',
    sections: [
      {
        id: 'about-content',
        label: '项目信息',
        fields: [
          { type: 'readonly', label: '名称', value: 'LiveBot' },
          { type: 'readonly', label: '平台', value: '抖音直播间 Tampermonkey 用户脚本' },
          { type: 'readonly', label: '说明', value: '当前页面配置用于控制自动监听与回复行为。' },
        ],
      },
    ],
  },
];
