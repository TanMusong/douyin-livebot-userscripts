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
        const cfg = loadConfig();
        const robotName = cfg.robotName;
        if (event.username === robotName) {
          continue;
        }
        const normalizedEvent =
          cfg.streamerName && event.gift === cfg.streamerName
            ? { ...event, gift: '礼物', count: 1 }
            : event;

        log.info(Module.GIFT, `捕获到礼物通知, 用户: ${normalizedEvent.username}, 礼物: ${normalizedEvent.gift}, 数量: ${normalizedEvent.count}`);

        const giftKey = `${normalizedEvent.username}-${normalizedEvent.gift}-${normalizedEvent.count}`

        if (giftKey === this.lastGiftKey) {
          continue;
        }

        this.lastGiftKey = giftKey

        callback(normalizedEvent)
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
