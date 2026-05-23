import { FloatingPanel } from './floating-panel';
import type { LogPanel } from './log-panel';
import type { UIManager } from './ui-manager';
import { configSchema } from '../config/schema';
import { loadConfig, saveConfigKey } from '../config/store';
import type { IConfig } from '../config/types';
import { applyStyles, styleActionButton, styleTextInput, uiTheme } from './styles';

export class SettingsPanel extends FloatingPanel {
  private currentConfig: IConfig;
  private leftNav?: HTMLElement;
  private rightContent?: HTMLElement;

  protected get title(): string {
    return '设置';
  }

  public constructor(logPanel: LogPanel, manager: UIManager) {
    super('settings-panel', manager, {
      left: 500,
      top: 18,
      width: 560,
      height: 380,
      minimized: false,
      zIndex: 1090,
    });
    // reference logPanel parameter to avoid unused parameter TS error
    void logPanel;
    this.currentConfig = loadConfig();
  }

  protected renderBody(): HTMLElement {
    const container = document.createElement('div');
    applyStyles(container, {
      display: 'grid',
      gridTemplateColumns: '132px minmax(0, 1fr)',
      gap: '12px',
      height: '100%',
      minHeight: '0',
    });

    this.leftNav = document.createElement('nav');
    applyStyles(this.leftNav, {
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      padding: '8px',
      background: uiTheme.surfaceMuted,
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '6px',
      boxSizing: 'border-box',
      minHeight: '0',
    });

    this.rightContent = document.createElement('div');
    applyStyles(this.rightContent, {
      overflowY: 'auto',
      padding: '10px',
      background: 'rgba(8, 9, 10, 0.42)',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '6px',
      boxSizing: 'border-box',
      minWidth: '0',
    });

    configSchema.forEach((cat, idx) => {
      const navItem = document.createElement('button');
      navItem.type = 'button';
      navItem.textContent = cat.label;
      applyStyles(navItem, {
        height: '30px',
        textAlign: 'left',
        padding: '0 10px',
        background: 'transparent',
        color: uiTheme.textMuted,
        border: '1px solid transparent',
        cursor: 'pointer',
        borderRadius: '6px',
        fontSize: '12px',
      });
      navItem.addEventListener('click', () => this.showCategory(idx));
      this.leftNav!.appendChild(navItem);
    });

    container.append(this.leftNav, this.rightContent);

    this.showCategory(0);

    return container;
  }

  private showCategory(index: number): void {
    if (!this.rightContent || !this.leftNav) return;
    Array.from(this.leftNav.children).forEach((c, i) => {
      const btn = c as HTMLButtonElement;
      btn.style.background = i === index ? uiTheme.accentSoft : 'transparent';
      btn.style.border = i === index ? `1px solid ${uiTheme.border}` : '1px solid transparent';
      btn.style.color = i === index ? uiTheme.text : uiTheme.textMuted;
    });

    const cat = configSchema[index];
    this.rightContent.innerHTML = '';

    const header = document.createElement('div');
    header.textContent = cat.label;
    applyStyles(header, {
      fontSize: '13px',
      fontWeight: '700',
      color: uiTheme.text,
      marginBottom: '10px',
    });

    this.rightContent.appendChild(header);

    cat.fields.forEach((field) => {
      const row = this.createFieldRow(field);
      this.rightContent!.appendChild(row);
    });
  }

  private createFieldRow(field: import('../config/schema').FieldSchema): HTMLElement {
    const container = document.createElement('div');
    applyStyles(container, {
      display: 'grid',
      gridTemplateColumns: 'minmax(140px, 1fr) auto',
      alignItems: 'center',
      gap: '12px',
      padding: '10px',
      marginBottom: '8px',
      background: 'rgba(255,255,255,0.035)',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '6px',
    });

    const label = document.createElement('div');
    applyStyles(label, {
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
      minWidth: '0',
    });

    const title = document.createElement('span');
    title.textContent = field.label;
    applyStyles(title, {
      color: uiTheme.text,
      fontSize: '12px',
      fontWeight: '600',
    });

    const desc = document.createElement('span');
    desc.textContent = field.description ?? '';
    applyStyles(desc, {
      color: uiTheme.textDim,
      fontSize: '11px',
    });

    label.appendChild(title);
    if (field.description) label.appendChild(desc);

    const controlWrap = document.createElement('div');
    applyStyles(controlWrap, {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      justifyContent: 'flex-end',
      minWidth: '0',
    });

    const current = (this.currentConfig as any)[field.key];

    if (field.type === 'boolean') {
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Boolean(current);
      applyStyles(input, {
        width: '16px',
        height: '16px',
        accentColor: uiTheme.accent,
        cursor: 'pointer',
      });
      input.addEventListener('change', () => {
        saveConfigKey(field.key as any, input.checked as any);
        (this.currentConfig as any)[field.key] = input.checked;
      });
      controlWrap.appendChild(input);
    } else if (field.type === 'string') {
      // Special handling for sensitive keys like aiApiKey
      if (field.key === 'aiApiKey') {
        const input = document.createElement('input');
        input.type = 'password';
        input.value = String(current ?? '');
        input.style.minWidth = '180px';
        styleTextInput(input);

        const showBtn = document.createElement('button');
        showBtn.type = 'button';
        showBtn.textContent = '显示';
        styleActionButton(showBtn);
        showBtn.addEventListener('click', () => {
          if (input.type === 'password') {
            input.type = 'text';
            showBtn.textContent = '隐藏';
          } else {
            input.type = 'password';
            showBtn.textContent = '显示';
          }
        });

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.textContent = '复制';
        styleActionButton(copyBtn);
        copyBtn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(input.value);
          } catch {
            // fallback
          }
        });

        input.addEventListener('change', () => {
          saveConfigKey(field.key as any, input.value as any);
          (this.currentConfig as any)[field.key] = input.value;
        });

        controlWrap.appendChild(input);
        controlWrap.appendChild(showBtn);
        controlWrap.appendChild(copyBtn);
      } else {
        const input = document.createElement('input');
        input.type = 'text';
        input.value = String(current ?? '');
        input.style.minWidth = '220px';
        styleTextInput(input);
        input.addEventListener('change', () => {
          saveConfigKey(field.key as any, input.value as any);
          (this.currentConfig as any)[field.key] = input.value;
        });
        controlWrap.appendChild(input);
      }
    } else if (field.type === 'number') {
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = String(field.min ?? 0);
      slider.max = String(field.max ?? 1000);
      slider.step = String(field.step ?? 1);
      slider.value = String(Number(current ?? 0));
      slider.style.width = '160px';
      slider.style.accentColor = uiTheme.accent;

      const numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.value = String(Number(current ?? 0));
      numInput.style.width = '72px';
      styleTextInput(numInput);
      numInput.addEventListener('change', () => {
        const v = Number(numInput.value || 0);
        slider.value = String(v);
        saveConfigKey(field.key as any, v as any);
        (this.currentConfig as any)[field.key] = v;
      });

      slider.addEventListener('input', () => {
        const v = Number(slider.value);
        numInput.value = String(v);
      });
      slider.addEventListener('change', () => {
        const v = Number(slider.value);
        saveConfigKey(field.key as any, v as any);
        (this.currentConfig as any)[field.key] = v;
      });

      controlWrap.appendChild(slider);
      controlWrap.appendChild(numInput);
    }

    container.appendChild(label);
    container.appendChild(controlWrap);
    return container;
  }
}
