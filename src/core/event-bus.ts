export class EventBus<Events> {
  private readonly handlers = new Map<string, Array<(payload: unknown) => void>>();

  public on<K extends keyof Events>(
    type: K,
    handler: (payload: Events[K]) => void | Promise<void>,
  ): () => void {
    const listeners = this.handlers.get(type as string) ?? [];
    listeners.push(handler as (payload: unknown) => void);
    this.handlers.set(type as string, listeners);
    return () => this.off(type, handler);
  }

  public off<K extends keyof Events>(
    type: K,
    handler: (payload: Events[K]) => void | Promise<void>,
  ): void {
    const key = type as string;
    const listeners = this.handlers.get(key);
    if (!listeners || listeners.length === 0) {
      return;
    }

    const target = handler as (payload: unknown) => void;
    const nextListeners = listeners.filter((listener) => listener !== target);
    if (nextListeners.length === 0) {
      this.handlers.delete(key);
      return;
    }

    this.handlers.set(key, nextListeners);
  }

  public clear(): void {
    this.handlers.clear();
  }

  public emit<K extends keyof Events>(type: K, payload: Events[K]): void {
    const listeners = this.handlers.get(type as string) ?? [];
    for (const listener of listeners) {
      listener(payload);
    }
  }
}
