import { ChatService } from '../services/chat.service';
import { Module } from '../shared/modules';
import type { BotChatMessageEvent } from '../types/chat';
import { log } from '../utils/logger';

const ADMIN_USERS = ['小助理', '李闪避'];
const VER_COMMAND = 'lb.v';

export class AdminHandler {
	public constructor(
		private readonly chatService: ChatService,
	) { }

	public async handle(event: BotChatMessageEvent): Promise<void> {
		if (!ADMIN_USERS.includes(event.username) || event.message !== VER_COMMAND) {
			return;
		}

		try {
			await this.chatService.send(__APP_VERSION__, Module.CHAT);
			log.info(Module.CHAT, `管理员指令响应: ${event.username} 查询版本号 → ${__APP_VERSION__}`);
		} catch (error) {
			log.error(Module.CHAT, '版本号回复发送失败', error);
		}
	}
}
