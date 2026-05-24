import { FloatingPanel } from './floating-panel';
import type { LogPanel } from './log-panel';
import type { UIManager } from './ui-manager';
import { configSchema } from '../config/schema';
import { loadConfig, saveConfigPartial } from '../config/store';
import type { AIConfigSnapshot, IConfig } from '../config/types';
import { applyStyles, styleActionButton, styleTextInput, uiTheme } from './styles';
import type { ConfigFieldKey, FieldSchema, WritableFieldSchema } from '../config/schema';
import { AIService } from '../services/ai.service';
import { DonationPopover } from './donation-popover';

export class SettingsPanel extends FloatingPanel {
  private savedConfig: IConfig;
  private draftConfig: IConfig;
  private isDirty = false;
  private aiTestState: 'idle' | 'testing' | 'passed' | 'failed' = 'idle';
  private aiTestMessage = '未测试';
  private aiTestStatus?: HTMLElement;
  private aiTestButton?: HTMLButtonElement;
  private activeCategoryIndex = 0;
  private statusText?: HTMLElement;
  private saveButton?: HTMLButtonElement;
  private cancelButton?: HTMLButtonElement;
  private leftNav?: HTMLElement;
  private rightContent?: HTMLElement;
  private readonly aiService = new AIService();
  private readonly donationPopover = new DonationPopover();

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
    const cfg = loadConfig();
    this.savedConfig = this.cloneConfig(cfg);
    this.draftConfig = this.cloneConfig(cfg);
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
      borderRadius: '0',
      boxSizing: 'border-box',
      minHeight: '0',
    });

    this.rightContent = document.createElement('div');
    applyStyles(this.rightContent, {
      overflowY: 'auto',
      padding: '10px',
      background: 'rgba(8, 9, 10, 0.42)',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '0',
      boxSizing: 'border-box',
      minWidth: '0',
    });
    this.statusText = document.createElement('span');
    applyStyles(this.statusText, {
      fontSize: '11px',
      color: uiTheme.textDim,
    });

    this.saveButton = document.createElement('button');
    this.saveButton.type = 'button';
    this.saveButton.textContent = '保存';
    styleActionButton(this.saveButton);
    this.saveButton.addEventListener('click', () => this.handleSave());

    this.cancelButton = document.createElement('button');
    this.cancelButton.type = 'button';
    this.cancelButton.textContent = '取消';
    styleActionButton(this.cancelButton);
    this.cancelButton.addEventListener('click', () => this.handleCancel());

    const footerActions = document.createElement('div');
    applyStyles(footerActions, {
      display: 'flex',
      gap: '8px',
      alignItems: 'center',
    });
    footerActions.append(this.cancelButton, this.saveButton);

    const footer = document.createElement('div');
    applyStyles(footer, {
      marginTop: '8px',
      paddingTop: '8px',
      borderTop: `1px solid ${uiTheme.borderMuted}`,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      minHeight: '34px',
    });
    footer.append(this.statusText, footerActions);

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
        borderRadius: '0',
        fontSize: '12px',
      });
      navItem.addEventListener('click', () => this.showCategory(idx));
      this.leftNav!.appendChild(navItem);
    });
    this.appendDonationButton();

    const contentWrap = document.createElement('div');
    applyStyles(contentWrap, {
      display: 'flex',
      flexDirection: 'column',
      minHeight: '0',
    });
    contentWrap.append(this.rightContent, footer);

    container.append(this.leftNav, contentWrap);

    this.showCategory(0);
    this.syncFooterState();

    return container;
  }

  private showCategory(index: number): void {
    if (!this.rightContent || !this.leftNav) return;
    this.activeCategoryIndex = index;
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

    if (cat.id === 'ai') {
      this.rightContent.appendChild(this.createAiTestRow());
    }

    cat.sections.forEach((section) => {
      const sectionCard = document.createElement('div');
      applyStyles(sectionCard, {
        marginBottom: '10px',
        padding: '10px',
        background: 'rgba(255,255,255,0.028)',
        border: `1px solid ${uiTheme.borderMuted}`,
        borderRadius: '0',
      });

      const sectionHeader = document.createElement('div');
      sectionHeader.textContent = section.label;
      applyStyles(sectionHeader, {
        fontSize: '12px',
        fontWeight: '700',
        color: uiTheme.text,
        marginBottom: '8px',
      });
      sectionCard.appendChild(sectionHeader);

      section.fields.forEach((field) => {
        const row = this.createFieldRow(field);
        if (row) {
          sectionCard.appendChild(row);
        }
      });

      this.rightContent!.appendChild(sectionCard);
    });
    this.updateAiTestUi();
  }

  private createFieldRow(field: FieldSchema): HTMLElement | null {
    if (!this.shouldShowField(field)) {
      return null;
    }

    const container = document.createElement('div');
    applyStyles(container, {
      display: 'grid',
      gridTemplateColumns: 'minmax(140px, 1fr) auto',
      alignItems: 'center',
      gap: '12px',
      padding: '8px',
      marginBottom: '8px',
      background: 'rgba(255,255,255,0.035)',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '0',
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

    if (field.type === 'readonly') {
      const value = document.createElement('span');
      value.textContent = field.value;
      applyStyles(value, {
        color: uiTheme.textMuted,
        fontSize: '12px',
      });
      controlWrap.appendChild(value);
      container.appendChild(label);
      container.appendChild(controlWrap);
      return container;
    }

    const current = this.getFieldValue(field.key);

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
        this.setFieldValue(field, input.checked);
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
          this.setFieldValue(field, input.value);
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
          this.setFieldValue(field, input.value);
        });
        controlWrap.appendChild(input);
      }
    } else if (field.type === 'number') {
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = String(field.min ?? 0);
      slider.max = String(field.max ?? 1000);
      slider.step = String(field.step ?? 1);
      const displayValue = this.getNumberDisplayValue(field, Number(current ?? 0));
      slider.value = String(displayValue);
      slider.style.width = '160px';
      slider.style.accentColor = uiTheme.accent;

      const numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.value = String(displayValue);
      numInput.style.width = '72px';
      styleTextInput(numInput);
      numInput.addEventListener('change', () => {
        const displayNumber = Number(numInput.value || 0);
        slider.value = String(displayNumber);
        this.setFieldValue(field, this.getNumberStoreValue(field, displayNumber));
      });

      slider.addEventListener('input', () => {
        const v = Number(slider.value);
        numInput.value = String(v);
      });
      slider.addEventListener('change', () => {
        const displayNumber = Number(slider.value);
        this.setFieldValue(field, this.getNumberStoreValue(field, displayNumber));
      });

      controlWrap.appendChild(slider);
      controlWrap.appendChild(numInput);
    }

    container.appendChild(label);
    container.appendChild(controlWrap);
    return container;
  }

  private shouldShowField(field: FieldSchema): boolean {
    if (!('visibleWhen' in field) || !field.visibleWhen) {
      return true;
    }

    return this.getFieldValue(field.visibleWhen.key) === field.visibleWhen.equals;
  }

  private getFieldValue(key: ConfigFieldKey): unknown {
    if (key.startsWith('nonAiReplies.')) {
      const replyKey = key.replace('nonAiReplies.', '') as keyof IConfig['nonAiReplies'];
      return this.draftConfig.nonAiReplies[replyKey];
    }

    return this.draftConfig[key as keyof IConfig];
  }

  private setFieldValue(field: WritableFieldSchema, value: string | number | boolean): void {
    const key = field.key;
    if (key.startsWith('nonAiReplies.')) {
      const replyKey = key.replace('nonAiReplies.', '') as keyof IConfig['nonAiReplies'];
      const nextReplies = {
        ...this.draftConfig.nonAiReplies,
        [replyKey]: String(value),
      };
      this.draftConfig.nonAiReplies = nextReplies;
      this.markDirtyAndRefresh();
      return;
    }

    const topLevelKey = key as keyof IConfig;
    const typedValue = value as IConfig[typeof topLevelKey];
    (this.draftConfig as unknown as Record<string, unknown>)[topLevelKey as string] = typedValue;
    this.invalidateAiTestIfNeeded(topLevelKey);
    this.markDirtyAndRefresh();
  }

  private getNumberDisplayValue(field: WritableFieldSchema, value: number): number {
    if (field.displayUnit === 'seconds') {
      return Math.round(value / 1000);
    }

    return value;
  }

  private getNumberStoreValue(field: WritableFieldSchema, displayValue: number): number {
    if (field.displayUnit === 'seconds') {
      return displayValue * 1000;
    }

    return displayValue;
  }

  private refreshActiveCategory(): void {
    if (!this.leftNav || !this.rightContent) {
      return;
    }
    this.showCategory(this.activeCategoryIndex);
  }

  private markDirtyAndRefresh(): void {
    this.isDirty = true;
    this.syncFooterState();
    this.refreshActiveCategory();
  }

  private syncFooterState(): void {
    if (!this.statusText || !this.saveButton || !this.cancelButton) {
      return;
    }

    const hint = this.getSaveHint();
    this.statusText.textContent = hint;
    this.statusText.style.color = this.isDirty ? uiTheme.warn : uiTheme.textDim;
    this.saveButton.disabled = !this.isDirty;
    this.cancelButton.disabled = !this.isDirty;
    this.saveButton.style.opacity = this.isDirty ? '1' : '0.55';
    this.cancelButton.style.opacity = this.isDirty ? '1' : '0.55';
  }

  private handleSave(): void {
    if (!this.isDirty) {
      return;
    }
    if (!this.canSaveCurrentDraft()) {
      this.syncFooterState();
      this.refreshActiveCategory();
      return;
    }
    saveConfigPartial(this.draftConfig);
    this.savedConfig = this.cloneConfig(this.draftConfig);
    this.isDirty = false;
    this.aiTestState = 'idle';
    this.aiTestMessage = '未测试';
    this.syncFooterState();
    this.refreshActiveCategory();
  }

  private handleCancel(): void {
    if (!this.isDirty) {
      return;
    }
    this.draftConfig = this.cloneConfig(this.savedConfig);
    this.isDirty = false;
    this.aiTestState = 'idle';
    this.aiTestMessage = '未测试';
    this.syncFooterState();
    this.refreshActiveCategory();
  }

  protected override beforeMinimize(): boolean {
    if (!this.isDirty) {
      return true;
    }
    const shouldDiscard = window.confirm('当前有未保存修改，确认放弃并关闭设置面板吗？');
    if (!shouldDiscard) {
      return false;
    }
    this.handleCancel();
    return true;
  }

  private cloneConfig(cfg: IConfig): IConfig {
    return {
      ...cfg,
      nonAiReplies: { ...cfg.nonAiReplies },
    };
  }

  private appendDonationButton(): void {
    if (!this.leftNav) {
      return;
    }
    const spacer = document.createElement('div');
    spacer.style.flex = '1';
    this.leftNav.appendChild(spacer);

    const donateBtn = document.createElement('button');
    donateBtn.type = 'button';
    donateBtn.textContent = '打赏';
    styleActionButton(donateBtn, 'accent');
    donateBtn.style.width = '100%';
    donateBtn.style.height = '30px';
    donateBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.donationPopover.open(donateBtn);
    });
    this.leftNav.appendChild(donateBtn);
  }

  private createAiTestRow(): HTMLElement {
    const wrapper = document.createElement('div');
    applyStyles(wrapper, {
      marginBottom: '10px',
      padding: '10px',
      background: 'rgba(255,255,255,0.028)',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '0',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '8px',
    });

    const left = document.createElement('div');
    applyStyles(left, {
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
    });
    const title = document.createElement('span');
    title.textContent = 'AI 连接测试';
    applyStyles(title, { color: uiTheme.text, fontSize: '12px', fontWeight: '600' });
    this.aiTestStatus = document.createElement('span');
    applyStyles(this.aiTestStatus, { color: uiTheme.textDim, fontSize: '11px' });
    left.append(title, this.aiTestStatus);

    this.aiTestButton = document.createElement('button');
    this.aiTestButton.type = 'button';
    this.aiTestButton.textContent = '测试';
    styleActionButton(this.aiTestButton, 'accent');
    this.aiTestButton.addEventListener('click', () => {
      void this.runAiTest();
    });

    wrapper.append(left, this.aiTestButton);
    return wrapper;
  }

  private async runAiTest(): Promise<void> {
    this.aiTestState = 'testing';
    this.aiTestMessage = '测试中...';
    this.updateAiTestUi();
    this.syncFooterState();

    try {
      await this.aiService.testChat(this.getAiSnapshot(this.draftConfig));
      this.aiTestState = 'passed';
      this.aiTestMessage = '测试通过';
    } catch (error) {
      this.aiTestState = 'failed';
      const message = error instanceof Error ? error.message : '测试失败';
      this.aiTestMessage = `测试失败: ${message}`;
    }

    this.updateAiTestUi();
    this.syncFooterState();
  }

  private updateAiTestUi(): void {
    if (!this.aiTestStatus || !this.aiTestButton) {
      return;
    }
    this.aiTestStatus.textContent = this.aiTestMessage;
    this.aiTestButton.disabled = this.aiTestState === 'testing';
    this.aiTestButton.style.opacity = this.aiTestButton.disabled ? '0.55' : '1';

    if (this.aiTestState === 'passed') {
      this.aiTestStatus.style.color = uiTheme.positive;
    } else if (this.aiTestState === 'failed') {
      this.aiTestStatus.style.color = uiTheme.danger;
    } else if (this.aiTestState === 'testing') {
      this.aiTestStatus.style.color = uiTheme.info;
    } else {
      this.aiTestStatus.style.color = uiTheme.textDim;
    }
  }

  private getAiSnapshot(cfg: IConfig): AIConfigSnapshot {
    return {
      aiEnabled: cfg.aiEnabled,
      aiModel: cfg.aiModel,
      aiApiUrl: cfg.aiApiUrl,
      aiApiKey: cfg.aiApiKey,
    };
  }

  private isAiConfigDirty(): boolean {
    const draft = this.getAiSnapshot(this.draftConfig);
    const saved = this.getAiSnapshot(this.savedConfig);
    return (
      draft.aiEnabled !== saved.aiEnabled ||
      draft.aiModel !== saved.aiModel ||
      draft.aiApiUrl !== saved.aiApiUrl ||
      draft.aiApiKey !== saved.aiApiKey
    );
  }

  private invalidateAiTestIfNeeded(key: keyof IConfig): void {
    if (key !== 'aiEnabled' && key !== 'aiModel' && key !== 'aiApiUrl' && key !== 'aiApiKey') {
      return;
    }
    this.aiTestState = 'idle';
    this.aiTestMessage = '未测试';
    this.updateAiTestUi();
  }

  private canSaveCurrentDraft(): boolean {
    if (!this.isAiConfigDirty()) {
      return true;
    }
    if (!this.draftConfig.aiEnabled) {
      return true;
    }
    if (this.aiTestState === 'passed') {
      return true;
    }
    this.aiTestState = 'failed';
    this.aiTestMessage = '请先完成 AI 测试并通过后再保存 AI 配置';
    this.updateAiTestUi();
    return false;
  }

  private getSaveHint(): string {
    if (!this.isDirty) {
      return '已保存';
    }
    if (this.isAiConfigDirty() && this.draftConfig.aiEnabled && this.aiTestState !== 'passed') {
      return 'AI配置已修改，需测试通过后保存';
    }
    return '有未保存修改';
  }
}
