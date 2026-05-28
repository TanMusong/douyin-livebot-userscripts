import type { IConfig } from './types';
import { config as defaultConfig } from './defaults';

const STORAGE_KEY = 'livebot_config_v1';
let runtimeEnabled = false;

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
  const withRuntimeEnabled = (cfg: IConfig): IConfig => ({ ...cfg, enabled: runtimeEnabled });
  if (!stored) {
    return withRuntimeEnabled({ ...defaultConfig });
  }
  try {
    return withRuntimeEnabled({ ...defaultConfig, ...stored } as IConfig);
  } catch {
    return withRuntimeEnabled({ ...defaultConfig });
  }
}

export function saveConfigPartial(partial: Partial<IConfig>): void {
  if (Object.prototype.hasOwnProperty.call(partial, 'enabled')) {
    runtimeEnabled = Boolean(partial.enabled);
  }
  const current = loadConfig();
  const persisted: Partial<IConfig> = { ...partial };
  delete (persisted as Partial<IConfig>).enabled;
  const merged = { ...current, ...persisted, enabled: runtimeEnabled } as IConfig;
  const toStore = { ...merged } as Partial<IConfig>;
  delete toStore.enabled;
  gmSet(STORAGE_KEY, toStore);
  notifySubscribers(merged);
}

export function saveConfigKey<K extends keyof IConfig>(key: K, value: IConfig[K]): void {
  if (key === 'enabled') {
    runtimeEnabled = Boolean(value);
    const next = { ...loadConfig(), enabled: runtimeEnabled } as IConfig;
    notifySubscribers(next);
    return;
  }
  const current = loadConfig();
  const next = { ...current, [key]: value } as IConfig;
  const toStore = { ...next } as Partial<IConfig>;
  delete toStore.enabled;
  gmSet(STORAGE_KEY, toStore);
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
