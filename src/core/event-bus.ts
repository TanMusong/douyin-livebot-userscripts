export class EventBus<Events> {
  private readonly handlers = new Map<string, Array<(payload: unknown) => void>>();

  public on<K extends keyof Events>(
    type: K,
    handler: (payload: Events[K]) => void | Promise<void>,
  ): void {
    const listeners = this.handlers.get(type as string) ?? [];
    listeners.push(handler as (payload: unknown) => void);
    this.handlers.set(type as string, listeners);
  }

  public emit<K extends keyof Events>(type: K, payload: Events[K]): void {
    const listeners = this.handlers.get(type as string) ?? [];
    for (const listener of listeners) {
      listener(payload);
    }
  }
}
