import type { IConfig } from './types';
import { config as defaultConfig } from './defaults';
import { GM_getValue, GM_setValue } from '$';

const STORAGE_KEY = 'livebot_config_v1';
const STREAMER_CONFIGS_KEY = 'livebot_streamer_configs_v1';
let runtimeEnabled = false;

type StreamerConfigMap = Record<string, Partial<IConfig>>;

function normalizeStreamerName(value: string | undefined | null): string | undefined {
const trimmed = (value ?? '').trim();
return trimmed ? trimmed : undefined;
}

function loadStreamerConfigs(): StreamerConfigMap {
const stored = GM_getValue(STREAMER_CONFIGS_KEY);
if (!stored || typeof stored !== 'object') {
return {};
}
return stored as StreamerConfigMap;
}

function saveStreamerConfigs(configs: StreamerConfigMap): void {
GM_setValue(STREAMER_CONFIGS_KEY, configs);
}

export function loadStreamerConfig(streamerName: string): Partial<IConfig> | undefined {
const normalized = normalizeStreamerName(streamerName);
if (!normalized) {
return undefined;
}
return loadStreamerConfigs()[normalized];
}

export function saveStreamerConfig(streamerName: string, partial: Partial<IConfig>): void {
const normalized = normalizeStreamerName(streamerName);
if (!normalized) {
return;
}
const configs = loadStreamerConfigs();
const configToStore = { ...partial } as Partial<IConfig>;
delete (configToStore as Partial<IConfig>).enabled;
delete (configToStore as Partial<IConfig>).robotName;
delete (configToStore as Partial<IConfig>).streamerName;
configs[normalized] = configToStore;
saveStreamerConfigs(configs);
}

export function deleteStreamerConfig(streamerName: string): void {
const normalized = normalizeStreamerName(streamerName);
if (!normalized) {
return;
}
const configs = loadStreamerConfigs();
if (!(normalized in configs)) {
return;
}
delete configs[normalized];
saveStreamerConfigs(configs);
}

export function ensureStreamerConfig(streamerName: string): void {
const normalized = normalizeStreamerName(streamerName);
if (!normalized) {
return;
}
const existing = loadStreamerConfig(normalized);
if (existing) {
return;
}
const defaultStreamerConfig: Partial<IConfig> = { ...defaultConfig };
delete (defaultStreamerConfig as Partial<IConfig>).enabled;
delete (defaultStreamerConfig as Partial<IConfig>).robotName;
delete (defaultStreamerConfig as Partial<IConfig>).streamerName;
saveStreamerConfig(normalized, defaultStreamerConfig);
}

export function listStreamerConfigs(): Array<{ streamerName: string; config: Partial<IConfig> }> {
return Object.entries(loadStreamerConfigs()).map(([streamerName, config]) => ({
streamerName,
config,
}));
}

export function loadConfig(): IConfig {
const stored = GM_getValue(STORAGE_KEY);
const withRuntimeEnabled = (cfg: IConfig): IConfig => ({ ...cfg, enabled: runtimeEnabled });
if (!stored || typeof stored !== 'object') {
return withRuntimeEnabled({ ...defaultConfig });
}

const current = { ...defaultConfig, ...(stored as Partial<IConfig>) } as IConfig;
const enabled = Boolean((stored as Partial<IConfig>).enabled ?? runtimeEnabled);
runtimeEnabled = enabled;
const streamerName = normalizeStreamerName(current.streamerName);
if (!streamerName) {
return withRuntimeEnabled({ ...current, enabled });
}

const streamerSaved = loadStreamerConfig(streamerName);
if (!streamerSaved) {
return withRuntimeEnabled({ ...current, enabled });
}

const merged = { ...defaultConfig, ...current, ...streamerSaved, enabled } as IConfig;
return withRuntimeEnabled(merged);
}

export function saveConfigPartial(partial: Partial<IConfig>): void {
if (Object.prototype.hasOwnProperty.call(partial, 'enabled')) {
runtimeEnabled = Boolean(partial.enabled);
}
const current = loadConfig();
const streamerName = normalizeStreamerName(current.streamerName);

if (streamerName) {
const streamerPartial: Partial<IConfig> = { ...partial };
delete (streamerPartial as Partial<IConfig>).enabled;
delete (streamerPartial as Partial<IConfig>).robotName;
delete (streamerPartial as Partial<IConfig>).streamerName;
saveStreamerConfig(streamerName, streamerPartial);
} else {
const persisted: Partial<IConfig> = { ...partial };
delete (persisted as Partial<IConfig>).enabled;
const merged = { ...current, ...persisted, enabled: runtimeEnabled } as IConfig;
const toStore = { ...merged } as Partial<IConfig>;
delete toStore.enabled;
GM_setValue(STORAGE_KEY, toStore);
}

notifySubscribers(loadConfig());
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
	GM_setValue(STORAGE_KEY, toStore);
	notifySubscribers(loadConfig());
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
	} catch { }
	return () => {
		const idx = listeners.indexOf(listener);
		if (idx >= 0) listeners.splice(idx, 1);
	};
}
