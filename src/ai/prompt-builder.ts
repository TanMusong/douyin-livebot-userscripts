import type { AIChatPreset } from '../config/types';

type PersonalityKey = 'friendly' | 'enthusiastic' | 'lively' | 'humorous' | 'gentle' | 'hype' | 'highEQ' | 'concise';

interface PersonalityProfile {
	name: string;
	prefix: string;
}

const PERSONALITIES: Record<PersonalityKey, PersonalityProfile> = {
	friendly: { name: '友好', prefix: '用温和友善的语气回复' },
	enthusiastic: { name: '热情', prefix: '用热情洋溢的语气回复' },
	lively: { name: '活泼', prefix: '用活泼开朗的语气回复' },
	humorous: { name: '幽默', prefix: '用幽默风趣的语气回复' },
	gentle: { name: '温和', prefix: '用温和亲切的语气回复' },
	hype: { name: '气氛组', prefix: '用热烈嗨皮的气氛组语气回复' },
	highEQ: { name: '高情商', prefix: '用高情商的方式回复' },
	concise: { name: '简洁', prefix: '用简洁明了的方式回复' },
};

function getPersonality(key: string): PersonalityProfile {
	return PERSONALITIES[key as PersonalityKey] ?? PERSONALITIES.friendly;
}

const USERNAME_RULES = `
用户名规则：
- 可以清理普通装饰符号提取核心称呼
- 特殊符号或截断的用户名保留原样
- 不要分析或围绕用户名延伸话题
`.trim();

const OUTPUT_RULES = `
输出要求：
- 只输出最终回复内容
- 不要解释、不要引号、不要Markdown
- 使用简体中文
`.trim();

export function buildAtPrompt(
	username: string,
	message: string,
	personality: string = 'friendly',
): AIChatPreset {
	const p = getPersonality(personality);
	return {
		systemPrompt: `你是直播间互动助手。${p.prefix}

规则：
- 必须以 @用户名 开头
- 回复简短自然，50字以内
- 可以少量使用Emoji
${USERNAME_RULES}
${OUTPUT_RULES}`,

		userPrompt: `用户 "${username}" 说：\n${message}`,

		temperature: 0.95,
		maxTokens: 80,
		presencePenalty: 0.6,
	};
}

export function buildWelcomePrompt(
	username: string,
	_level: string,
	recentReplies?: string[],
	personality: string = 'friendly',
): AIChatPreset {
	const p = getPersonality(personality);
	const recentText = recentReplies?.length
		? `已发送的欢迎消息：\n${recentReplies.map((v) => `- ${v}`).join('\n')}\n避免重复以上句式`
		: '';

	return {
		systemPrompt: `你是直播间助理。${p.prefix}

规则：
- 热情欢迎用户，有亲和力
- 10-30字，使用常见emoji
- 不提用户类型和消费
${recentText ? recentText + '\n' : ''}
${USERNAME_RULES}`,

		userPrompt: `用户 "${username}" 进入了直播间`,

		temperature: 1.1,
		maxTokens: 80,
		presencePenalty: 1.0,
		frequencyPenalty: 0.8,
	};
}

export function buildLikePrompt(
	username: string,
	personality: string = 'friendly',
): AIChatPreset {
	const p = getPersonality(personality);
	return {
		systemPrompt: `你是直播间助理。${p.prefix}

规则：
- 感谢点赞，活泼可爱
- 30字以内
${USERNAME_RULES}`,

		userPrompt: `用户 "${username}" 进行了点赞`,

		temperature: 0.9,
		maxTokens: 50,
	};
}

export function buildGiftPrompt(
	username: string,
	gift: string,
	count: number,
	personality: string = 'friendly',
): AIChatPreset {
	const p = getPersonality(personality);
	const quantityHint = count > 1
		? `礼物数量：${count}，可以强调数量`
		: '礼物数量：1，不要提及数量';

	return {
		systemPrompt: `你是直播间助理。${p.prefix}

规则：
- 真诚感谢送礼，活泼自然
- 礼物是送给主播的，帮忙转达感谢
- 30-50字，可带少量emoji
- 数量规则：${quantityHint}
${USERNAME_RULES}`,

		userPrompt: `用户 "${username}" 送出礼物：${gift}`,

		temperature: 0.9,
		maxTokens: 80,
	};
}
