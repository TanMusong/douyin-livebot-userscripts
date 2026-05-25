import type { IConfig } from '../config/types';
import { getRandomEmoji, giftEmojis, highLevelWelcomeEmojis, likeEmojis, welcomeEmojis } from '../utils/emoji';

interface TemplateContext {
	username: string;
	gift?: string;
	count?: number;
	emoji?: string;
}

export class ReplyService {
	public buildWelcome(username: string, cfg: IConfig): string {
		return this.render(cfg.nonAiReplies.welcome, {
			username,
			emoji: this.pickEmojiFromPool(cfg.welcomeEmojiPool, welcomeEmojis),
		});
	}

	public buildHighLevelWelcome(username: string, cfg: IConfig): string {
		return this.render(cfg.nonAiReplies.highLevelWelcome, {
			username,
			emoji: this.pickEmojiFromPool(cfg.highLevelWelcomeEmojiPool, highLevelWelcomeEmojis),
		});
	}

	public buildLike(username: string, cfg: IConfig): string {
		return this.render(cfg.nonAiReplies.like, {
			username,
			emoji: this.pickEmojiFromPool(cfg.likeEmojiPool, likeEmojis),
		});
	}

	public buildGift(username: string, gift: string, count: number, cfg: IConfig): string {
		return this.render(cfg.nonAiReplies.gift, {
			username,
			gift,
			count,
			emoji: this.pickEmojiFromPool(cfg.giftEmojiPool, giftEmojis),
		});
	}

	public buildMention(username: string, cfg: IConfig): string {
		return this.render(cfg.nonAiReplies.mention, { username });
	}

	private render(template: string, context: TemplateContext): string {
		const values: Record<string, string> = {
			username: context.username,
			gift: context.gift ?? '',
			count: String(context.count ?? ''),
			emoji: context.emoji ?? '',
		};

		return template.replace(/\{(username|gift|count|emoji)\}/g, (_, key: string) => values[key] ?? '').trim();
	}

	private pickEmojiFromPool(poolText: string | undefined, fallback: string[]): string {
		const pool = Array.from(poolText ?? '').filter((token) => /\p{Extended_Pictographic}/u.test(token));
		const source = pool.length ? pool : fallback;
		return getRandomEmoji(source);
	}
}
