import type { IConfig } from './types';
import { config as defaultConfig } from './defaults';
import { GM_getValue, GM_setValue } from '$';
import { getRoomId } from '../platform/douyin/identity';

const STREAMER_CONFIGS_KEY = 'livebot_streamer_configs_v1';
let runtimeEnabled = false;

type StreamerConfigMap = Record<string, Partial<IConfig>>;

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

export function loadStreamerConfig(roomId: string): Partial<IConfig> | undefined {
	if (!roomId) {
		return undefined;
	}
	return loadStreamerConfigs()[roomId];
}

export function saveStreamerConfig(roomId: string, partial: Partial<IConfig>): void {
	if (!roomId) {
		return;
	}
	const configs = loadStreamerConfigs();
	const configToStore = { ...partial } as Partial<IConfig>;
	configs[roomId] = { ...configs[roomId], ...configToStore };
	saveStreamerConfigs(configs);
}

export function deleteStreamerConfig(roomId: string): void {
	if (!roomId) {
		return;
	}
	const configs = loadStreamerConfigs();
	if (!(roomId in configs)) {
		return;
	}
	delete configs[roomId];
	saveStreamerConfigs(configs);
}

export function ensureStreamerConfig(roomId: string): void {
	if (!roomId) {
		return;
	}
	const existing = loadStreamerConfig(roomId);
	if (existing) {
		return;
	}
	const defaultStreamerConfig: Partial<IConfig> = { ...defaultConfig };
	saveStreamerConfig(roomId, defaultStreamerConfig);
}

export function listStreamerConfigs(): Array<{ roomId: string; streamerName: string; config: Partial<IConfig> }> {
	const configs = loadStreamerConfigs();
	const result: Array<{ roomId: string; streamerName: string; config: Partial<IConfig> }> = [];
	for (const [roomId, config] of Object.entries(configs)) {
		const streamerName = (config as Record<string, unknown>).streamerName as string || '';
		result.push({ roomId, streamerName, config });
	}
	return result;
}

export function updateStreamerDisplayName(roomId: string, streamerName: string): void {
	if (!roomId) {
		return;
	}
	const configs = loadStreamerConfigs();
	const config = configs[roomId];
	if (config) {
		(config as Record<string, unknown>).streamerName = streamerName;
		saveStreamerConfigs(configs);
	}
}

export function loadConfig(): IConfig {
	const roomId = getRoomId();
	if (!roomId) {
		return { ...defaultConfig };
	}
	const streamerSaved = loadStreamerConfig(roomId);
	if (!streamerSaved) {
		return { ...defaultConfig };
	}
	return { ...defaultConfig, ...streamerSaved } as IConfig;
}

export function setRuntimeEnabled(value: boolean): void {
	runtimeEnabled = value;
	notifySubscribers(loadConfig());
}

export function isRuntimeEnabled(): boolean {
	return runtimeEnabled;
}

export function saveConfigPartial(partial: Partial<IConfig>): void {
	const roomId = getRoomId();
	if (!roomId) {
		return;
	}
	const streamerPartial: Partial<IConfig> = { ...partial };
	if (Object.keys(streamerPartial).length > 0) {
		saveStreamerConfig(roomId, streamerPartial);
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
