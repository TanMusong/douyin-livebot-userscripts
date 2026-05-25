export interface PanelUiState {
  left: number;
  top: number;
  width: number;
  height: number;
  minimized: boolean;
}

export interface MinimizedButtonUiState {
  side: 'left' | 'right';
  top: number;
  topRatio?: number;
}

export interface UiState {
  panels: Record<string, PanelUiState>;
  minimizedButtons: Record<string, MinimizedButtonUiState>;
}

const STORAGE_KEY = 'livebot_ui_state_v1';

const defaultUiState: UiState = {
  panels: {},
  minimizedButtons: {},
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function gmGet(key: string): unknown {
  try {
    const g = (window as unknown as { GM_getValue?: (target: string) => unknown }).GM_getValue;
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

function gmSet(key: string, value: unknown): void {
  try {
    const s = (window as unknown as { GM_setValue?: (target: string, payload: unknown) => void }).GM_setValue;
    if (typeof s === 'function') {
      s(key, value);
      return;
    }
  } catch {}
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function loadUiState(): UiState {
  const stored = gmGet(STORAGE_KEY);
  if (!stored || typeof stored !== 'object') {
    return defaultUiState;
  }
  const parsed = stored as Partial<UiState>;
  return {
    panels: parsed.panels ?? {},
    minimizedButtons: parsed.minimizedButtons ?? {},
  };
}

export function savePanelUiState(panelId: string, state: PanelUiState): void {
  const current = loadUiState();
  const next: UiState = {
    ...current,
    panels: {
      ...current.panels,
      [panelId]: state,
    },
  };
  gmSet(STORAGE_KEY, next);
}

export function getPanelUiState(panelId: string): PanelUiState | undefined {
  return loadUiState().panels[panelId];
}

export function saveMinimizedButtonUiState(panelId: string, state: MinimizedButtonUiState): void {
  const current = loadUiState();
  const next: UiState = {
    ...current,
    minimizedButtons: {
      ...current.minimizedButtons,
      [panelId]: state,
    },
  };
  gmSet(STORAGE_KEY, next);
}

export function getMinimizedButtonUiState(panelId: string): MinimizedButtonUiState | undefined {
  return loadUiState().minimizedButtons[panelId];
}

export function normalizePanelUiState<T extends PanelUiState>(input: T): T {
  const safeWidth = clamp(input.width, 800, Math.max(800, window.innerWidth - 6));
  const safeHeight = clamp(input.height, 500, Math.max(500, window.innerHeight - 6));
  const safeLeft = clamp(input.left, 6, Math.max(6, window.innerWidth - safeWidth - 6));
  const safeTop = clamp(input.top, 6, Math.max(6, window.innerHeight - safeHeight - 6));

  return {
    ...input,
    left: safeLeft,
    top: safeTop,
    width: safeWidth,
    height: safeHeight,
  };
}

export function normalizeMinimizedButtonUiState(input: MinimizedButtonUiState): MinimizedButtonUiState {
  const maxTop = Math.max(6, window.innerHeight - 28 - 6);
  const ratioTop = typeof input.topRatio === 'number'
    ? clamp(Math.round(input.topRatio * maxTop), 6, maxTop)
    : input.top;
  const safeTop = clamp(ratioTop, 6, maxTop);
  return {
    side: input.side,
    top: safeTop,
    topRatio: safeTop / maxTop,
  };
}
