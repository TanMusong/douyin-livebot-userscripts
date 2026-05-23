import { FloatingPanel } from './floating-panel';
import type { LogPanel } from './log-panel';
import type { UIManager } from './ui-manager';
import { configSchema } from '../config/schema';
import { loadConfig, saveConfigKey } from '../config/store';
import type { IConfig } from '../config/types';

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
    container.style.display = 'flex';
    container.style.flexDirection = 'row';
    container.style.gap = '12px';
    container.style.height = '100%';

    // left navigation
    this.leftNav = document.createElement('nav');
    this.leftNav.style.width = '140px';
    this.leftNav.style.display = 'flex';
    this.leftNav.style.flexDirection = 'column';
    this.leftNav.style.gap = '6px';
    this.leftNav.style.padding = '8px';
    this.leftNav.style.background = 'rgba(255,255,255,0.02)';
    this.leftNav.style.border = '1px solid rgba(255,255,255,0.06)';
    this.leftNav.style.boxSizing = 'border-box';

    // right content
    this.rightContent = document.createElement('div');
    this.rightContent.style.flex = '1';
    this.rightContent.style.overflowY = 'auto';
    this.rightContent.style.padding = '8px';
    this.rightContent.style.background = 'rgba(12,14,18,0.02)';
    this.rightContent.style.border = '1px solid rgba(255,255,255,0.06)';
    this.rightContent.style.boxSizing = 'border-box';

    // build nav and content panes
    configSchema.forEach((cat, idx) => {
      const navItem = document.createElement('button');
      navItem.type = 'button';
      navItem.textContent = cat.label;
      navItem.style.textAlign = 'left';
      navItem.style.padding = '8px';
      navItem.style.background = 'transparent';
      navItem.style.color = '#cbd5e1';
      navItem.style.border = '1px solid transparent';
      navItem.style.cursor = 'pointer';
      navItem.style.borderRadius = '0';
      navItem.addEventListener('click', () => this.showCategory(idx));
      this.leftNav!.appendChild(navItem);
    });

    container.append(this.leftNav, this.rightContent);

    // show first category by default
    this.showCategory(0);

    return container;
  }

  private showCategory(index: number): void {
    if (!this.rightContent || !this.leftNav) return;
    // clear selection styles
    Array.from(this.leftNav.children).forEach((c, i) => {
      const btn = c as HTMLButtonElement;
      btn.style.background = i === index ? 'rgba(255,255,255,0.04)' : 'transparent';
      btn.style.border = i === index ? '1px solid rgba(255,255,255,0.06)' : '1px solid transparent';
    });

    const cat = configSchema[index];
    this.rightContent.innerHTML = '';

    const header = document.createElement('div');
    header.textContent = cat.label;
    header.style.fontSize = '13px';
    header.style.fontWeight = '700';
    header.style.color = '#e6eef6';
    header.style.marginBottom = '8px';

    this.rightContent.appendChild(header);

    cat.fields.forEach((field) => {
      const row = this.createFieldRow(field);
      this.rightContent!.appendChild(row);
    });
  }

  private createFieldRow(field: import('../config/schema').FieldSchema): HTMLElement {
    const container = document.createElement('div');
    container.style.display = 'flex';
    container.style.alignItems = 'center';
    container.style.justifyContent = 'space-between';
    container.style.padding = '8px';
    container.style.marginBottom = '6px';
    container.style.background = 'transparent';
    container.style.border = '1px solid rgba(255,255,255,0.02)';

    const label = document.createElement('div');
    label.style.display = 'flex';
    label.style.flexDirection = 'column';
    label.style.gap = '4px';

    const title = document.createElement('span');
    title.textContent = field.label;
    title.style.color = '#d8dee9';
    title.style.fontSize = '12px';

    const desc = document.createElement('span');
    desc.textContent = field.description ?? '';
    desc.style.color = '#94a3b8';
    desc.style.fontSize = '11px';

    label.appendChild(title);
    if (field.description) label.appendChild(desc);

    const controlWrap = document.createElement('div');
    controlWrap.style.display = 'flex';
    controlWrap.style.alignItems = 'center';
    controlWrap.style.gap = '8px';

    const current = (this.currentConfig as any)[field.key];

    if (field.type === 'boolean') {
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Boolean(current);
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

        const showBtn = document.createElement('button');
        showBtn.type = 'button';
        showBtn.textContent = '显示';
        showBtn.style.padding = '4px 6px';
        showBtn.style.fontSize = '11px';
        showBtn.style.cursor = 'pointer';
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
        copyBtn.style.padding = '4px 6px';
        copyBtn.style.fontSize = '11px';
        copyBtn.style.cursor = 'pointer';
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

      const numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.value = String(Number(current ?? 0));
      numInput.style.width = '72px';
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
