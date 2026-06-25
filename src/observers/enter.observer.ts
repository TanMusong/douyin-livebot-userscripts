import { CHATROOM_ID, CHAT_LIST_QUERY } from '../platform/douyin/selectors';
import { parseEnterEvent } from '../platform/douyin/parser';
import type { BotEnterEvent } from '../types/chat';
import { log } from '../utils/logger';
import { Module } from '../shared/modules';
import { loadIdentity } from '../platform/douyin/identity';
import { BaseObserver } from './base.observer';

export class EnterObserver extends BaseObserver {
  private callback?: (event: BotEnterEvent) => void;

  public observe(callback: (event: BotEnterEvent) => void): void {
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
    if (chatLists.length < 2) {
      this.scheduleReconnect(() => this.connect());
      return;
    }

    const bottomList = chatLists[1];
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type !== 'childList') {
          continue;
        }

        for (const node of mutation.addedNodes) {
          if (!(node instanceof HTMLElement)) {
            continue;
          }

          const event = parseEnterEvent(node);
          const robotName = loadIdentity().robotName;
          if (!event || event.username === robotName) {
            continue;
          }
          log.info(Module.ENTER, `捕获到进场通知, 用户: ${event.username}`);
          callback(event);
        }
      }
    });

    observer.observe(bottomList, {
      childList: true,
      subtree: true,
    });
    this.setMutationObserver(observer);

    log.info(Module.ENTER, '进入通知监听器已启动');
  }
}
