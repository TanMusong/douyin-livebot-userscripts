import type { IConfig } from './types';
import { config as defaultConfig } from './defaults';

const STORAGE_KEY = 'livebot_config_v1';

function gmGet(key: string): any {
  try {
    const g = (window as any).GM_getValue;
    if (typeof g === 'function') {
      return g(key);
    }
  } catch {}
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

function gmSet(key: string, value: any): void {
  try {
    const s = (window as any).GM_setValue;
    if (typeof s === 'function') {
      s(key, value);
      return;
    }
  } catch {}
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function loadConfig(): IConfig {
  const stored = gmGet(STORAGE_KEY);
  if (!stored) {
    return { ...defaultConfig };
  }
  try {
    return { ...defaultConfig, ...stored } as IConfig;
  } catch {
    return { ...defaultConfig };
  }
}

export function saveConfigPartial(partial: Partial<IConfig>): void {
  const current = loadConfig();
  const merged = { ...current, ...partial };
  gmSet(STORAGE_KEY, merged);
  notifySubscribers(merged as IConfig);
}

export function saveConfigKey<K extends keyof IConfig>(key: K, value: IConfig[K]): void {
  const current = loadConfig();
  const next = { ...current, [key]: value } as IConfig;
  gmSet(STORAGE_KEY, next);
  notifySubscribers(next);
}

type ConfigListener = (cfg: IConfig) => void;
const listeners: ConfigListener[] = [];

function notifySubscribers(cfg: IConfig): void {
  for (const l of listeners.slice()) {
    try {
      l(cfg);
    } catch {
      // swallow
    }
  }
}

export function subscribeConfig(listener: ConfigListener): () => void {
  listeners.push(listener);
  // immediately call with current
  try {
    listener(loadConfig());
  } catch {}
  return () => {
    const idx = listeners.indexOf(listener);
    if (idx >= 0) listeners.splice(idx, 1);
  };
}
