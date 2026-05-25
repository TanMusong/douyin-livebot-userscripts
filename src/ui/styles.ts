export const uiTheme = {
  surface: 'linear-gradient(145deg, rgba(22, 31, 61, 0.7), rgba(10, 16, 34, 0.76))',
  surfaceRaised: 'linear-gradient(145deg, rgba(25, 35, 66, 0.84), rgba(13, 20, 40, 0.88))',
  surfaceMuted: 'rgba(26, 38, 68, 0.44)',
  border: 'rgba(150, 178, 255, 0.52)',
  borderMuted: 'rgba(124, 148, 206, 0.28)',
  text: '#e9f0ff',
  textMuted: '#b7c2dd',
  textDim: '#7f8fb8',
  accent: '#82a7ff',
  accentSoft: 'rgba(130, 167, 255, 0.2)',
  positive: '#32d57f',
  warn: '#ffd24f',
  danger: '#ff5e5e',
  info: '#3ea7ff',
};

export function applyStyles<T extends HTMLElement>(element: T, styles: Record<string, string>): T {
  Object.assign(element.style, styles);
  return element;
}

export function styleActionButton(button: HTMLButtonElement, variant: 'default' | 'accent' = 'default'): void {
  applyStyles(button, {
    height: '30px',
    padding: '0 12px',
    border: variant === 'accent' ? `1px solid ${uiTheme.border}` : `1px solid ${uiTheme.borderMuted}`,
    borderRadius: '10px',
    background: variant === 'accent'
      ? 'linear-gradient(145deg, rgba(130,167,255,0.28), rgba(78,115,211,0.16))'
      : 'rgba(255,255,255,0.04)',
    color: uiTheme.text,
    cursor: 'pointer',
    fontSize: '12px',
    lineHeight: '28px',
    boxSizing: 'border-box',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  });
}

export function styleTextInput(input: HTMLInputElement): void {
  applyStyles(input, {
    height: '32px',
    padding: '0 10px',
    border: `1px solid ${uiTheme.borderMuted}`,
    borderRadius: '10px',
    background: 'rgba(12, 19, 38, 0.72)',
    color: uiTheme.text,
    outline: 'none',
    fontSize: '12px',
    boxSizing: 'border-box',
  });
}

export function styleSelect(select: HTMLSelectElement): void {
  applyStyles(select, {
    height: '32px',
    padding: '0 10px',
    border: `1px solid ${uiTheme.borderMuted}`,
    borderRadius: '10px',
    background: 'rgba(12, 19, 38, 0.78)',
    color: uiTheme.text,
    outline: 'none',
    fontSize: '12px',
    cursor: 'pointer',
    boxSizing: 'border-box',
  });
}
