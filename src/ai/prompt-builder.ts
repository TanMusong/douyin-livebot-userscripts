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

function buildIdentity(streamerName: string): string {
	const room = streamerName ? `${streamerName}的` : '';
	return `你是${room}直播间中的观众助手。`;
}

const USERNAME_RULES = `用户名规则：可清理装饰符号提取核心称呼，全符号用户名或清理后为空则保留用户名原样，不要围绕用户名延伸话题`;
const OUTPUT_RULES = `只输出最终回复，不要解释或引号，使用简体中文`;

const GIFT_RULES = '礼物是观众送给主播的，你是代替主播感谢观众，不要代表主播发言，不要使用欢迎相关措辞，只表达感谢，不要表达收到';

export function buildAtPrompt(
	username: string,
	message: string,
	personality: string = 'friendly',
	streamerName: string = '',
	context?: string,
): AIChatPreset {
	const p = getPersonality(personality);
	const contextText = context
		? `\n该用户的历史对话：\n${context}\n根据上下文进行连贯回复。`
		: '';
	return {
		systemPrompt: `${buildIdentity(streamerName)}${p.prefix}。50字以内，以@用户名开头。${USERNAME_RULES}。${OUTPUT_RULES}${contextText}`,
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
	streamerName: string = '',
): AIChatPreset {
	const p = getPersonality(personality);
	const room = streamerName ? `${streamerName}的` : '';
	const recentText = recentReplies?.length
		? `。已发送的消息：${recentReplies.join('、')}，避免重复句式`
		: '';

	return {
		systemPrompt: `${buildIdentity(streamerName)}${p.prefix}。欢迎进入${room}直播间的用户，10-30字，用emoji。不提用户类型和消费。${USERNAME_RULES}${recentText}。${OUTPUT_RULES}`,
		userPrompt: `用户 "${username}" 进入了${room}直播间`,
		temperature: 1.1,
		maxTokens: 80,
		presencePenalty: 1.0,
		frequencyPenalty: 0.8,
	};
}

export function buildLikePrompt(
	username: string,
	personality: string = 'friendly',
	streamerName: string = '',
): AIChatPreset {
	const p = getPersonality(personality);
	return {
		systemPrompt: `${buildIdentity(streamerName)}${p.prefix}。感谢用户点赞，30字以内。${USERNAME_RULES}。${OUTPUT_RULES}`,
		userPrompt: `用户 "${username}" 在${streamerName ? `${streamerName}的` : ''}直播间进行了点赞`,
		temperature: 0.9,
		maxTokens: 50,
	};
}

export function buildGiftPrompt(
	username: string,
	gift: string,
	count: number,
	personality: string = 'friendly',
	streamerName: string = '',
): AIChatPreset {
	const p = getPersonality(personality);
	// const quantityHint = count > 1 ? `数量${count}个，可强调` : '1个，不要提数量';
	const quantityHint = `数量${count}个，不要提数量`;

	const room = streamerName ? `${streamerName}的` : '';

	return {
		systemPrompt: `${buildIdentity(streamerName)}${p.prefix}。观众 "${username}" 在${room}直播间送给主播礼物「${gift}」，代替主播向观众表达感谢，30-50字，可带emoji。数量：${quantityHint}。${GIFT_RULES}。${USERNAME_RULES}。${OUTPUT_RULES}`,
		userPrompt: `用户 "${username}" 在${room}直播间送出礼物：${gift}`,
		temperature: 0.9,
		maxTokens: 80,
	};
}
