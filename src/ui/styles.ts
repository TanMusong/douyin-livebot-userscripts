export const uiTheme = {
  surface: 'rgba(18, 19, 20, 0.96)',
  surfaceRaised: 'rgba(28, 30, 29, 0.98)',
  surfaceMuted: 'rgba(35, 37, 35, 0.78)',
  border: 'rgba(195, 166, 104, 0.22)',
  borderMuted: 'rgba(255, 255, 255, 0.08)',
  text: '#f2efe7',
  textMuted: '#b8b2a6',
  textDim: '#878277',
  accent: '#d6a84f',
  accentSoft: 'rgba(214, 168, 79, 0.16)',
  positive: '#4fbf8f',
  warn: '#e2b84f',
  danger: '#df6a58',
  info: '#5d9cec',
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
    borderRadius: '6px',
    background: variant === 'accent' ? uiTheme.accentSoft : 'rgba(255,255,255,0.045)',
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
    borderRadius: '6px',
    background: 'rgba(8, 9, 10, 0.72)',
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
    borderRadius: '6px',
    background: 'rgba(8, 9, 10, 0.82)',
    color: uiTheme.text,
    outline: 'none',
    fontSize: '12px',
    cursor: 'pointer',
    boxSizing: 'border-box',
  });
}
