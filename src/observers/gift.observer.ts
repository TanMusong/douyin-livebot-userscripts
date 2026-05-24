import { parseGiftEvent } from '../platform/douyin/parser';
import { GIFT_CONTAINER } from '../platform/douyin/selectors';
import { Module } from '../shared/modules';
import type { BotGiftEvent } from '../types/chat';
import { log } from '../utils/logger';
import { loadConfig } from '../config/store';
import { BaseObserver } from './base.observer';

export class GiftObserver extends BaseObserver {
  private callback?: (event: BotGiftEvent) => void;

  private lastGiftKey = '';

  public observe(callback: (event: BotGiftEvent) => void): void {
    this.callback = callback;
    this.start();
  }

  protected connect(): void {
    const callback = this.callback;
    if (!callback || !this.isRunning) {
      return;
    }

    const giftTray = document.querySelector(GIFT_CONTAINER);
    if (!giftTray) {
      this.scheduleReconnect(() => this.connect());
      return;
    }

    const observer = new MutationObserver(() => {
      const giftCards = giftTray.querySelectorAll(
        '.L2b9fZRi',
      )

      for (const card of giftCards) {
        if (!(card instanceof HTMLElement)) {
          continue;
        }

        log.trace(Module.GIFT, `尝试解析礼物事件，节点内容：${card.outerHTML}`);

        const event = parseGiftEvent(card)

        if (!event) {
          continue;
        }
        const robotName = loadConfig().robotName;
        if (event.username === robotName) {
          continue;
        }
        log.info(Module.GIFT, `捕获到礼物通知, 用户: ${event.username}, 礼物: ${event.gift}, 数量: ${event.count}`);

        const giftKey = `${event.username}-${event.gift}-${event.count}`

        if (giftKey === this.lastGiftKey) {
          continue;
        }

        this.lastGiftKey = giftKey

        callback(event)
      }
    })

    observer.observe(giftTray, {
      childList: true,
      subtree: true,
      characterData: true,
    })
    this.setMutationObserver(observer);

    log.info(Module.GIFT, '礼物监听器已启动')
  }

  public override disconnect(): void {
    super.disconnect();
    this.lastGiftKey = '';
  }
}
