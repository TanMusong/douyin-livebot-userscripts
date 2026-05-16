import { CHATROOM_ID, HIGH_LEVEL_CONTAINER_QUERY } from '../platform/douyin/selectors';
import { parseHighLevelEnterEvent } from '../platform/douyin/parser';
import type { BotHighLevelEnterEvent } from '../types/chat';
import { log } from '../utils/logger';
import { Module } from '../shared/modules';

import { loadConfig } from '../config/store';

export class HighLevelObserver {

	public constructor() { }


	public observe(callback: (event: BotHighLevelEnterEvent) => void): void {
		const chatContainer = document.getElementById(CHATROOM_ID);
		if (!chatContainer) {
			window.setTimeout(() => this.observe(callback), 1000);
			return;
		}

		const highLevelContainer = chatContainer.querySelector(HIGH_LEVEL_CONTAINER_QUERY);
		if (!highLevelContainer) {
			window.setTimeout(() => this.observe(callback), 1000);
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
					const robotName = loadConfig().robotName;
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

		log.info(Module.ENTER, '用户进入横幅监听器已启动');
	}
}
