import { parseChatEvent } from '../platform/douyin/parser';
import { CHATROOM_ID, CHAT_LIST_QUERY } from '../platform/douyin/selectors';
import { Module } from '../shared/modules';
import type { BotChatEvent } from '../types/chat';
import { log } from '../utils/logger';
import { loadIdentity } from '../platform/douyin/identity';
import { BaseObserver } from './base.observer';

export class ChatObserver extends BaseObserver {
	private callback?: (event: BotChatEvent) => void;

	private lastHandlerId = -1;

	public observe(callback: (event: BotChatEvent) => void): void {
		this.callback = callback;
		this.start();
	}

	protected connect(): void {
		const callback = this.callback;
		if (!callback || !this.isRunning) {
			return;
		}

		const chatContainer = document.getElementById(CHATROOM_ID);
		if (!chatContainer) {
			this.scheduleReconnect(() => this.connect());
			return;
		}

		const chatLists = chatContainer.querySelectorAll(CHAT_LIST_QUERY);
		if (chatLists.length < 1) {
			this.scheduleReconnect(() => this.connect());
			return;
		}

		const messageList = chatLists[0];
		const observer = new MutationObserver((mutations) => {
			for (const mutation of mutations) {
				if (mutation.type !== 'childList') {
					continue;
				}

				for (const node of mutation.addedNodes) {
					if (!(node instanceof HTMLElement)) {
						continue;
					}

					const index = Number(node.getAttribute('data-index') ?? -1);
					if (index < this.lastHandlerId) {
						continue;
					}
					this.lastHandlerId = index;
					const robotName = loadIdentity().robotName;
					const event = parseChatEvent(node, robotName);
					if (!event) {
						continue;
					}
					log.info(Module.CHAT, `捕获到${event.type}消息, 用户: ${event.username}, 消息: ${event.message}`);
					callback(event);
				}
			}
		});

		observer.observe(messageList, {
			childList: true,
			subtree: true,
		});
		this.setMutationObserver(observer);

		log.info(Module.CHAT, '对话消息监听器已启动');
	}

	public override disconnect(): void {
		super.disconnect();
		this.lastHandlerId = -1;
	}
}
