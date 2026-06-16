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

const USERNAME_RULES = `用户名规则：可清理装饰符号提取核心称呼，特殊用户名保留原样，不要围绕用户名延伸话题`;

const OUTPUT_RULES = `只输出最终回复，不要解释或引号，使用简体中文`;

export function buildAtPrompt(
	username: string,
	message: string,
	personality: string = 'friendly',
): AIChatPreset {
	const p = getPersonality(personality);
	return {
		systemPrompt: `你是直播间互动助手。${p.prefix}。50字以内，以@用户名开头。${USERNAME_RULES}。${OUTPUT_RULES}`,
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
		? `。已发送的消息：${recentReplies.join('、')}，避免重复句式`
		: '';

	return {
		systemPrompt: `你是直播间助理。${p.prefix}。欢迎进入直播间的用户，10-30字，用emoji。不提用户类型和消费。${USERNAME_RULES}${recentText}。${OUTPUT_RULES}`,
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
		systemPrompt: `你是直播间助理。${p.prefix}。感谢用户点赞，30字以内。${USERNAME_RULES}。${OUTPUT_RULES}`,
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
	const quantityHint = count > 1 ? `数量${count}个，可强调` : '1个，不要提数量';

	return {
		systemPrompt: `你是直播间助理。${p.prefix}。感谢用户送礼，礼物是给主播的帮忙转达，30-50字，可带emoji。数量：${quantityHint}。${USERNAME_RULES}。${OUTPUT_RULES}`,
		userPrompt: `用户 "${username}" 送出礼物：${gift}`,
		temperature: 0.9,
		maxTokens: 80,
	};
}
