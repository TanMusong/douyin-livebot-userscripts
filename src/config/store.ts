import type { IConfig } from './types';
import { config as defaultConfig } from './defaults';
import { GM_getValue, GM_setValue } from '$';
import { loadIdentity } from '../platform/douyin/identity';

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
	const { streamerName } = loadIdentity();
	if (!streamerName) {
		return { ...defaultConfig };
	}
	const streamerSaved = loadStreamerConfig(streamerName);
	if (!streamerSaved) {
		return { ...defaultConfig };
	}
	return { ...defaultConfig, ...streamerSaved } as IConfig;
}

export function setRuntimeEnabled(value: boolean): void {
	runtimeEnabled = value;
}

export function isRuntimeEnabled(): boolean {
	return runtimeEnabled;
}

export function saveConfigPartial(partial: Partial<IConfig>): void {
	const { streamerName } = loadIdentity();
	if (!streamerName) {
		return;
	}
	const streamerPartial: Partial<IConfig> = { ...partial };
	if (Object.keys(streamerPartial).length > 0) {
		saveStreamerConfig(streamerName, streamerPartial);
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
	try {
		listener(loadConfig());
	} catch { }
	return () => {
		const idx = listeners.indexOf(listener);
		if (idx >= 0) listeners.splice(idx, 1);
	};
}
