export const uiTheme = {
  surface: 'rgba(8, 14, 22, 0.58)',
  surfaceRaised: 'rgba(12, 20, 31, 0.72)',
  surfaceMuted: 'rgba(17, 30, 45, 0.48)',
  border: 'rgba(95, 228, 255, 0.45)',
  borderMuted: 'rgba(110, 196, 220, 0.25)',
  text: '#dbf8ff',
  textMuted: '#8ab4c4',
  textDim: '#6790a0',
  accent: '#39e3ff',
  accentSoft: 'rgba(57, 227, 255, 0.18)',
  positive: '#47f0af',
  warn: '#ffc35a',
  danger: '#ff7080',
  info: '#78d8ff',
};

export function applyStyles<T extends HTMLElement>(element: T, styles: Record<string, string>): T {
  Object.assign(element.style, styles);
  return element;
}

export function styleActionButton(button: HTMLButtonElement, variant: 'default' | 'accent' = 'default'): void {
  applyStyles(button, {
    height: '26px',
    padding: '0 10px',
    border: variant === 'accent' ? `1px solid ${uiTheme.border}` : `1px solid ${uiTheme.borderMuted}`,
    borderRadius: '0',
    background: variant === 'accent' ? uiTheme.accentSoft : 'rgba(77, 170, 197, 0.09)',
    color: variant === 'accent' ? uiTheme.text : uiTheme.textMuted,
    cursor: 'pointer',
    fontSize: '11px',
    lineHeight: '24px',
    boxSizing: 'border-box',
  });
}

export function styleTextInput(input: HTMLInputElement): void {
  applyStyles(input, {
    height: '28px',
    padding: '0 9px',
    border: `1px solid ${uiTheme.borderMuted}`,
    borderRadius: '0',
    background: 'rgba(5, 18, 28, 0.65)',
    color: uiTheme.text,
    outline: 'none',
    fontSize: '12px',
    boxSizing: 'border-box',
  });
}

export function styleSelect(select: HTMLSelectElement): void {
  applyStyles(select, {
    height: '28px',
    padding: '0 8px',
    border: `1px solid ${uiTheme.borderMuted}`,
    borderRadius: '0',
    background: 'rgba(5, 18, 28, 0.75)',
    color: uiTheme.text,
    outline: 'none',
    fontSize: '12px',
    cursor: 'pointer',
    boxSizing: 'border-box',
  });
}
