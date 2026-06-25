import { CHATROOM_ID, HIGH_LEVEL_CONTAINER_QUERY } from '../platform/douyin/selectors';
import { parseHighLevelEnterEvent } from '../platform/douyin/parser';
import type { BotHighLevelEnterEvent } from '../types/chat';
import { log } from '../utils/logger';
import { Module } from '../shared/modules';
import { loadIdentity } from '../platform/douyin/identity';
import { BaseObserver } from './base.observer';

export class HighLevelObserver extends BaseObserver {
	private callback?: (event: BotHighLevelEnterEvent) => void;

	public observe(callback: (event: BotHighLevelEnterEvent) => void): void {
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

		const highLevelContainer = chatContainer.querySelector(HIGH_LEVEL_CONTAINER_QUERY);
		if (!highLevelContainer) {
			this.scheduleReconnect(() => this.connect());
			return;
		}

		const observer = new MutationObserver((mutations) => {
			for (const mutation of mutations) {
				if (mutation.type !== 'childList') {
					continue;
				}

				for (const node of mutation.addedNodes) {
					if (!(node instanceof HTMLElement)) {
						continue;
					}

					const event = parseHighLevelEnterEvent(node);
					if (!event) {
						log.warn(Module.ENTER, '横幅解析失败：', node.outerHTML);
						continue;
					}
					const robotName = loadIdentity().robotName;
					if (event.username === robotName) {
						continue;
					}
					log.info(Module.ENTER, `捕获到用户进入横幅通知, 用户: ${event.username}`);
					callback(event);
				}
			}
		});

		observer.observe(highLevelContainer, {
			childList: true,
			subtree: true,
		});
		this.setMutationObserver(observer);

		log.info(Module.ENTER, '用户进入横幅监听器已启动');
	}
}
