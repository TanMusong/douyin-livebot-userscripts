import type { IConfig } from './types';
import { config as defaultConfig } from './defaults';
import { GM_getValue, GM_setValue } from '$';

const STORAGE_KEY = 'livebot_config_v1';
const STREAMER_CONFIGS_KEY = 'livebot_streamer_configs_v1';
let runtimeEnabled = false;

interface Identity {
	robotName: string;
	streamerName: string;
}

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
	configs[normalized] = { ...configs[normalized], ...configToStore };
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
	if (!stored || typeof stored !== 'object') {
		return { ...defaultConfig };
	}

	const current = { ...defaultConfig, ...(stored as Partial<IConfig>) } as IConfig;
	const { streamerName } = loadIdentity();
	if (!streamerName) {
		return current;
	}

	const streamerSaved = loadStreamerConfig(streamerName);
	if (!streamerSaved) {
		return current;
	}

	return { ...defaultConfig, ...current, ...streamerSaved } as IConfig;
}

export function loadIdentity(): Identity {
	const stored = GM_getValue(STORAGE_KEY) as Record<string, unknown> | undefined;
	const robotName = (stored?.robotName as string) ?? (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_LIVEBOT_ROBOT_NAME ?? 'LiveBot';
	const streamerName = normalizeStreamerName(stored?.streamerName as string) ?? '';
	return { robotName, streamerName };
}

export function saveIdentity(partial: Partial<Identity>): void {
	const current = GM_getValue(STORAGE_KEY) as Record<string, unknown> ?? {};
	const next = { ...current } as Record<string, unknown>;
	if (partial.robotName !== undefined) {
		next.robotName = partial.robotName;
	}
	if (partial.streamerName !== undefined) {
		next.streamerName = partial.streamerName;
	}
	GM_setValue(STORAGE_KEY, next);
	notifySubscribers(loadConfig());
}

export function setRuntimeEnabled(value: boolean): void {
	runtimeEnabled = value;
}

export function isRuntimeEnabled(): boolean {
	return runtimeEnabled;
}

export function saveConfigPartial(partial: Partial<IConfig>): void {
	const current = loadConfig();
	const { streamerName } = loadIdentity();

	if (streamerName) {
		const streamerPartial: Partial<IConfig> = { ...partial };
		if (Object.keys(streamerPartial).length > 0) {
			saveStreamerConfig(streamerName, streamerPartial);
		}
	} else {
		const persisted: Partial<IConfig> = { ...partial };
		const toStore = { ...current, ...persisted } as Partial<IConfig>;
		GM_setValue(STORAGE_KEY, toStore);
	}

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
