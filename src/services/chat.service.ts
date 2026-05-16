import { log } from '../utils/logger';
import { sendMessage } from '../platform/douyin/sender';
import { Module } from '../shared/modules';

interface QueuedMessage {
  message: string;
  module: Module;
}

export class ChatService {
  private static readonly MAX_QUEUE_SIZE = 3;
  private static readonly SEND_DELAY_MS = 500;

  private isSending = false;
  private messageQueue: QueuedMessage[] = [];

  public async send(message: string, module: Module): Promise<void> {
    if (this.isSending) {
      // 队列已满时，移除最早的一条并输出warn日志
      if (this.messageQueue.length >= ChatService.MAX_QUEUE_SIZE) {
        const removed = this.messageQueue.shift();
        log.warn(module, '消息发送频繁, 丢弃本条消息:', removed!.message);
      }
      // 将新消息加入队列
      this.messageQueue.push({ message, module });
      return;
    }

    this.isSending = true;

    try {
      await sendMessage(message, module);
    } finally {
      window.setTimeout(() => {
        this.isSending = false;
        // 处理队列中的下一条消息
        if (this.messageQueue.length > 0) {
          const next = this.messageQueue.shift();
          this.send(next!.message, next!.module);
        }
      }, ChatService.SEND_DELAY_MS);
    }
  }
}
