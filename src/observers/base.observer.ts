export abstract class BaseObserver {
  private retryTimerId: number | null = null;
  private mutationObserver: MutationObserver | null = null;
  private running = false;

  public start(): void {
    if (this.running) {
      return;
    }

    this.running = true;
    this.connect();
  }

  public disconnect(): void {
    this.running = false;
    this.clearRetryTimer();
    this.disconnectMutationObserver();
  }

  protected get isRunning(): boolean {
    return this.running;
  }

  protected setMutationObserver(observer: MutationObserver): void {
    this.disconnectMutationObserver();
    this.mutationObserver = observer;
  }

  protected scheduleReconnect(connect: () => void, delayMs = 1000): void {
    if (!this.running || this.retryTimerId !== null) {
      return;
    }

    this.retryTimerId = window.setTimeout(() => {
      this.retryTimerId = null;
      if (!this.running) {
        return;
      }

      connect();
    }, delayMs);
  }

  protected abstract connect(): void;

  private clearRetryTimer(): void {
    if (this.retryTimerId === null) {
      return;
    }

    window.clearTimeout(this.retryTimerId);
    this.retryTimerId = null;
  }

  private disconnectMutationObserver(): void {
    if (!this.mutationObserver) {
      return;
    }

    this.mutationObserver.disconnect();
    this.mutationObserver = null;
  }
}
