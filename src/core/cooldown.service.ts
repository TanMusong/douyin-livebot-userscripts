import { Module } from "../shared/modules";

export class CooldownService {
  private readonly history = new Map<string, number>();

  public check(module: Module, key: string, cooldownMs: number, ext?: string): number {
    const fullKey = ext ? `${module}:${key}:${ext}` : `${module}:${key}`;
    const now = Date.now();
    const lastTime = this.history.get(fullKey);
    if (lastTime && now - lastTime < cooldownMs) {
      const remainingMs = cooldownMs - (now - lastTime);
      const remainingSeconds = Math.max(0, Math.round((remainingMs / 1000) * 100) / 100);
      return remainingSeconds;
    }

    this.history.set(fullKey, now);
    return 0;
  }
}
