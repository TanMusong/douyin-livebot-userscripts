import { FloatingPanel } from './floating-panel';
import type { LogPanel } from './log-panel';
import type { UIManager } from './ui-manager';
import { configSchema } from '../config/schema';
import { deleteStreamerConfig, isRuntimeEnabled, listStreamerConfigs, loadConfig, saveConfigPartial, saveStreamerConfig, setRuntimeEnabled, subscribeConfig } from '../config/store';
import { loadIdentity, onIdentityChange, getRoomId } from '../platform/douyin/identity';
import type { AIConfigSnapshot, IConfig } from '../config/types';
import { applyStyles, styleActionButton, styleTextInput, uiTheme } from './styles';
import type { ConfigFieldKey, FieldSchema, WritableFieldSchema } from '../config/schema';
import { AIService } from '../services/ai.service';
import { PromptOverlay } from './prompt-overlay';

type IconName =
  | 'gear'
  | 'chat'
  | 'spark'
  | 'info'
  | 'toggle'
  | 'bot'
  | 'timer'
  | 'gift'
  | 'at'
  | 'brain'
  | 'link'
  | 'key'
  | 'star'
  | 'book';

const ICON_PATHS: Record<IconName, string> = {
  gear: '<path d="M9.9 1.7h2.2l.4 1.7c.4.1.9.3 1.3.5l1.5-.9 1.6 1.6-.9 1.5c.2.4.4.9.5 1.3l1.7.4v2.2l-1.7.4c-.1.4-.3.9-.5 1.3l.9 1.5-1.6 1.6-1.5-.9c-.4.2-.9.4-1.3.5l-.4 1.7H9.9l-.4-1.7c-.4-.1-.9-.3-1.3-.5l-1.5.9-1.6-1.6.9-1.5c-.2-.4-.4-.9-.5-1.3l-1.7-.4V8l1.7-.4c.1-.4.3-.9.5-1.3l-.9-1.5 1.6-1.6 1.5.9c.4-.2.9-.4 1.3-.5l.4-1.7Z"/><circle cx="11" cy="9.9" r="2.3"/>',
  chat: '<path d="M3 4.7a2.2 2.2 0 0 1 2.2-2.2h11.6A2.2 2.2 0 0 1 19 4.7v6.1a2.2 2.2 0 0 1-2.2 2.2H9l-3.8 3v-3H5.2A2.2 2.2 0 0 1 3 10.8Z"/><path d="M6.4 7.2h9.2M6.4 10h5.8"/>',
  spark: '<path d="M10.9 2.2 12.7 6l3.8 1.8-3.8 1.8-1.8 3.8-1.8-3.8L5.3 7.8 9 6Z"/><path d="M16.1 11.8 17 13.7l1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9Z"/>',
  info: '<circle cx="11" cy="9.9" r="7.2"/><path d="M11 8.6v5M11 6.1h.01"/>',
  toggle: '<rect x="2.2" y="5.1" width="17.6" height="9.6" rx="4.8"/><circle cx="14.8" cy="9.9" r="2.6"/>',
  bot: '<rect x="4.2" y="5.2" width="13.6" height="9.4" rx="2.1"/><path d="M8 9.9h.01M14 9.9h.01M11 2.7v2.5M8.2 13.2h5.6"/>',
  timer: '<circle cx="11" cy="10.6" r="6.6"/><path d="M11 10.6 13.9 8M8.2 2.7h5.6"/>',
  gift: '<rect x="3.2" y="7.1" width="15.6" height="10.3" rx="1.8"/><path d="M3.2 10.3h15.6M11 7.1v10.3M8.6 5.1c0-1.2 1.1-2.2 2.4-2.2v4.2H9.5c-.8 0-.9-.6-.9-1.2Zm4.8 0c0-1.2-1.1-2.2-2.4-2.2v4.2h1.5c.8 0 .9-.6.9-1.2Z"/>',
  at: '<circle cx="11" cy="9.9" r="6.8"/><path d="M14.3 9.9v2.1a1.3 1.3 0 0 0 2.6 0V9.9a5.9 5.9 0 1 0-1.9 4.4"/><circle cx="11" cy="9.9" r="2.3"/>',
  brain: '<path d="M8.1 5.2a2.6 2.6 0 0 1 4.6-1.6 2.5 2.5 0 0 1 4 2.8 2.6 2.6 0 0 1 .5 4.8 2.5 2.5 0 0 1-2.3 3.7H9.1a2.6 2.6 0 0 1-2.5-3.7 2.6 2.6 0 0 1 .5-5 2.5 2.5 0 0 1 1-.9Z"/><path d="M9.1 8.4h3.5M11 8.4v5.1M12.6 10.8h2.4"/>',
  link: '<path d="m8 12.8-1.7 1.7a3 3 0 0 1-4.3-4.3l2.8-2.8A3 3 0 0 1 9 7.1"/><path d="m14 7 1.7-1.7a3 3 0 1 1 4.3 4.3l-2.8 2.8A3 3 0 0 1 13 12.7"/><path d="M7.9 9.9h6.2"/>',
  key: '<circle cx="7" cy="9.9" r="2.5"/><path d="M9.4 9.9h8.4M14.3 9.9v2.1M16.7 9.9v1.2"/>',
  star: '<path d="m11 2.8 2.3 4.6 5.1.7-3.7 3.5.9 5-4.6-2.4-4.6 2.4.9-5-3.7-3.5 5.1-.7Z"/>',
  book: '<path d="M4.1 3.8h10.5a2.2 2.2 0 0 1 2.2 2.2V16a2 2 0 0 0-2-2H4.1Z"/><path d="M4.1 3.8v10.3a2 2 0 0 0 2 2h10.7"/>',
};

const CATEGORY_ICONS: Record<string, IconName> = {
  general: 'gear',
  features: 'chat',
  ai: 'spark',
  'streamer-configs': 'book',
  about: 'info',
};

const SECTION_ICONS: Record<string, IconName> = {
  runtime: 'gear',
  welcome: 'chat',
  'high-level-welcome': 'star',
  like: 'chat',
  gift: 'gift',
  mention: 'at',
  chat: 'at',
  provider: 'brain',
  'about-content': 'book',
};

const FIELD_ICONS: Partial<Record<ConfigFieldKey, IconName>> = {
  debugMode: 'gear',
  aiEnabled: 'spark',
  welcomeMessage: 'chat',
  welcomeMessageCooldown: 'timer',
  'nonAiReplies.welcome': 'chat',
  highLevelUserWelcomeMessage: 'star',
  highLevelUserWelcomeMessageCooldown: 'timer',
  'nonAiReplies.highLevelWelcome': 'chat',
  thankLikeMessage: 'chat',
  thankLikeMessageCooldown: 'timer',
  'nonAiReplies.like': 'chat',
  thankGiftMessage: 'gift',
  thankGiftMessageCooldown: 'timer',
  'nonAiReplies.gift': 'chat',
  welcomeEmojiPool: 'spark',
  highLevelWelcomeEmojiPool: 'spark',
  likeEmojiPool: 'spark',
  giftEmojiPool: 'spark',
  mentionReply: 'at',
  'nonAiReplies.mention': 'chat',
  aiModel: 'brain',
  aiApiType: 'link',
  aiApiUrl: 'link',
  aiApiKey: 'key',
  aiPersonality: 'spark',
};

const MESSAGE_TEXT_KEYS: ConfigFieldKey[] = [
  'nonAiReplies.welcome',
  'nonAiReplies.highLevelWelcome',
  'nonAiReplies.like',
  'nonAiReplies.gift',
];

const EMOJI_POOL_KEYS: ConfigFieldKey[] = [
  'welcomeEmojiPool',
  'highLevelWelcomeEmojiPool',
  'likeEmojiPool',
  'giftEmojiPool',
];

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
  private botToggleButton?: HTMLButtonElement;
  private footerBar?: HTMLElement;
  private leftNav?: HTMLElement;
  private rightContent?: HTMLElement;
  private readonly aiService = new AIService();
  private readonly prompt = PromptOverlay.shared();

  protected get title(): string {
    return '设置';
  }

  public constructor(logPanel: LogPanel, manager: UIManager) {
    super('settings-panel', manager, {
      left: 500,
      top: 18,
      width: 560,
      height: 420,
      minimized: true,
      zIndex: 1090,
    });
    void logPanel;
    const cfg = loadConfig();
    this.savedConfig = this.cloneConfig(cfg);
    this.draftConfig = this.cloneConfig(cfg);
    subscribeConfig((next) => {
      this.savedConfig = this.cloneConfig(next);
      if (!this.isDirty) {
        this.draftConfig = this.cloneConfig(next);
      }
      this.refreshActiveCategory();
      this.syncFooterState();
    });
    onIdentityChange(() => {
      this.refreshActiveCategory();
      this.syncFooterState();
    });
  }

  protected renderBody(): HTMLElement {
    const container = document.createElement('div');
    applyStyles(container, {
      display: 'grid',
      gridTemplateColumns: '136px minmax(0, 1fr)',
      gap: '10px',
      height: '100%',
      minHeight: '0',
    });

    this.leftNav = document.createElement('nav');
    applyStyles(this.leftNav, {
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      padding: '10px',
      background: 'rgba(20, 30, 58, 0.5)',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '10px',
      boxSizing: 'border-box',
      minHeight: '0',
    });

    this.rightContent = document.createElement('div');
    applyStyles(this.rightContent, {
      overflowY: 'auto',
      padding: '10px 12px',
      background: 'rgba(8, 13, 30, 0.62)',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '10px 10px 0 0',
      boxSizing: 'border-box',
      minWidth: '0',
      flex: '1',
    });

    this.footerBar = document.createElement('div');
    applyStyles(this.footerBar, {
      height: '56px',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderTop: 'none',
      borderRadius: '0 0 10px 10px',
      background: 'rgba(14, 22, 42, 0.72)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 12px',
      boxSizing: 'border-box',
      gap: '8px',
    });

    this.statusText = document.createElement('span');
    applyStyles(this.statusText, {
      fontSize: '11px',
      color: uiTheme.textDim,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      minWidth: '0',
      flex: '1',
    });

    this.saveButton = document.createElement('button');
    this.saveButton.type = 'button';
    this.saveButton.textContent = '保存当前主播配置';
    styleActionButton(this.saveButton, 'accent');
    applyStyles(this.saveButton, {
      minWidth: '136px',
      marginLeft: 'auto',
    });
    this.saveButton.addEventListener('click', () => {
      void this.handleSave();
    });

    this.botToggleButton = document.createElement('button');
    this.botToggleButton.type = 'button';
    styleActionButton(this.botToggleButton, 'accent');
    applyStyles(this.botToggleButton, {
      minWidth: '120px',
    });
    this.botToggleButton.addEventListener('click', () => {
      void this.handleBotToggle();
    });

    configSchema.forEach((cat, idx) => {
      const navItem = document.createElement('button');
      navItem.type = 'button';
      navItem.dataset.navType = 'category';
      applyStyles(navItem, {
        height: '34px',
        textAlign: 'left',
        padding: '0 10px',
        background: 'transparent',
        color: uiTheme.textMuted,
        border: '1px solid transparent',
        cursor: 'pointer',
        borderRadius: '10px',
        fontSize: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
      });
      const icon = document.createElement('span');
      icon.append(this.createIcon(CATEGORY_ICONS[cat.id] ?? 'info'));
      const text = document.createElement('span');
      text.textContent = cat.label;
      navItem.append(icon, text);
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

    this.footerBar.append(this.statusText, this.saveButton, this.botToggleButton);
    contentWrap.append(this.rightContent, this.footerBar);
    container.append(this.leftNav, contentWrap);

    this.showCategory(0);
    this.syncFooterState();
    return container;
  }

  private showCategory(index: number): void {
    if (!this.rightContent || !this.leftNav) {
      return;
    }

    this.activeCategoryIndex = index;
    Array.from(this.leftNav.children).forEach((c, i) => {
      const btn = c as HTMLButtonElement;
      if (btn.type !== 'button' || btn.dataset.navType !== 'category') {
        return;
      }
      btn.style.background = i === index ? uiTheme.accentSoft : 'transparent';
      btn.style.border = i === index ? `1px solid ${uiTheme.border}` : '1px solid transparent';
      btn.style.color = i === index ? uiTheme.text : uiTheme.textMuted;
    });

    const cat = configSchema[index];
    this.rightContent.innerHTML = '';

    const showSave = cat.id !== 'about' && cat.id !== 'streamer-configs';
    if (this.saveButton) {
      this.saveButton.style.display = showSave ? 'inline-flex' : 'none';
    }
    if (this.statusText) {
      this.statusText.style.display = showSave ? 'block' : 'none';
    }
    if (this.botToggleButton) {
      this.botToggleButton.style.marginLeft = showSave ? '0' : 'auto';
    }
    if (this.footerBar) {
      this.footerBar.style.display = 'flex';
    }

    if (cat.id === 'about') {
      this.rightContent.appendChild(this.createAboutContent());
      return;
    }

    cat.sections.forEach((section) => {
      if (cat.id === 'ai' && section.id === 'chat' && !this.draftConfig.aiEnabled) {
        return;
      }

      const sectionWrap = document.createElement('div');
      applyStyles(sectionWrap, {
        marginBottom: '22px',
      });

      const sectionHeader = document.createElement('div');
      applyStyles(sectionHeader, {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '12px',
        fontWeight: '700',
        color: uiTheme.text,
        marginBottom: '10px',
      });
      sectionHeader.append(this.createIcon(SECTION_ICONS[section.id] ?? 'info', 13));
      const sectionLabel = document.createElement('span');
      sectionLabel.textContent = section.label;
      sectionHeader.append(sectionLabel);
      sectionWrap.appendChild(sectionHeader);

      if (cat.id === 'streamer-configs' && section.id === 'config-list') {
        sectionWrap.appendChild(this.createStreamerConfigList());
        this.rightContent!.appendChild(sectionWrap);
        return;
      }

      section.fields.forEach((field) => {
        const row = this.createFieldRow(field);
        if (row) {
          sectionWrap.appendChild(row);
        }
      });

      if (cat.id === 'ai' && section.id === 'provider' && this.draftConfig.aiEnabled) {
        if (this.isAiConfigDirty()) {
          sectionWrap.appendChild(this.createAiTestRow());
        }
      }

      this.rightContent!.appendChild(sectionWrap);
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
      gridTemplateColumns: 'minmax(170px, 1fr) minmax(220px, auto)',
      alignItems: 'center',
      gap: '12px',
      padding: '10px 10px',
      minHeight: '52px',
      marginBottom: '10px',
      background: 'rgba(255,255,255,0.04)',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '10px',
    });

    const label = document.createElement('div');
    applyStyles(label, {
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
      minWidth: '0',
    });

    const title = document.createElement('span');
    applyStyles(title, {
      color: uiTheme.text,
      fontSize: '12px',
      fontWeight: '600',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      minHeight: '20px',
    });
    const iconName = field.type === 'readonly' ? 'info' : FIELD_ICONS[(field as WritableFieldSchema).key] ?? 'info';
    title.append(this.createIcon(iconName, 13));

    const titleText = document.createElement('span');
    titleText.textContent = field.label;
    title.append(titleText);
    label.appendChild(title);

    if (field.description) {
      const desc = document.createElement('span');
      desc.textContent = field.description;
      applyStyles(desc, {
        color: uiTheme.textDim,
        fontSize: '11px',
      });
      label.appendChild(desc);
    }
    if (
      field.type === 'string' &&
      MESSAGE_TEXT_KEYS.includes(field.key) &&
      this.draftConfig.aiEnabled
    ) {
      const aiHint = document.createElement('span');
      aiHint.textContent = '消息将优先使用 AI 生成回复';
      applyStyles(aiHint, {
        color: uiTheme.textDim,
        fontSize: '11px',
      });
      label.appendChild(aiHint);
    }

    const controlWrap = document.createElement('div');
    applyStyles(controlWrap, {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      justifyContent: 'flex-end',
      minWidth: '0',
      minHeight: '32px',
    });

    if (field.type === 'readonly') {
      const value = document.createElement('span');
      value.textContent = this.resolveReadonlyValue(field.value);
      applyStyles(value, {
        color: uiTheme.textMuted,
        fontSize: '12px',
      });
      controlWrap.appendChild(value);
      container.append(label, controlWrap);
      return container;
    }

    const current = this.getFieldValue(field.key);

    if (field.type === 'boolean') {
      const toggle = this.createToggle(Boolean(current), (next) => {
        this.setFieldValue(field, next);
      });
      controlWrap.appendChild(toggle);
    } else if (field.type === 'string') {
      if (field.key === 'aiApiKey') {
        const input = document.createElement('input');
        input.type = 'password';
        input.value = String(current ?? '');
        input.style.minWidth = '190px';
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
            // noop
          }
        });

        input.addEventListener('change', () => {
          this.setFieldValue(field, input.value);
        });

        controlWrap.append(input, showBtn, copyBtn);
      } else {
        const input = document.createElement('input');
        input.type = 'text';
        input.value = field.type === 'string' && EMOJI_POOL_KEYS.includes(field.key)
          ? this.keepEmojiOnly(String(current ?? ''))
          : String(current ?? '');
        input.style.minWidth = '220px';
        styleTextInput(input);
        if (EMOJI_POOL_KEYS.includes(field.key)) {
          input.addEventListener('input', () => {
            const cleaned = this.keepEmojiOnly(input.value);
            if (input.value !== cleaned) {
              input.value = cleaned;
            }
          });
        }
        input.addEventListener('change', () => {
          const nextValue = EMOJI_POOL_KEYS.includes(field.key)
            ? this.keepEmojiOnly(input.value)
            : input.value;
          if (input.value !== nextValue) {
            input.value = nextValue;
          }
          this.setFieldValue(field, nextValue);
        });
        controlWrap.appendChild(input);
      }
    } else if (field.type === 'number') {
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = String(field.min ?? 10);
      slider.max = String(field.max ?? 600);
      slider.step = String(field.step ?? 1);
      const displayValue = this.getNumberDisplayValue(field, Number(current ?? 10));
      slider.value = String(displayValue);
      slider.style.width = '168px';
      slider.style.accentColor = uiTheme.accent;

      const numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.value = String(displayValue);
      numInput.min = String(field.min ?? 10);
      numInput.max = String(field.max ?? 600);
      numInput.style.width = '74px';
      styleTextInput(numInput);

      numInput.addEventListener('change', () => {
        const displayNumber = Math.min(Math.max(Number(numInput.value || 10), Number(numInput.min)), Number(numInput.max));
        slider.value = String(displayNumber);
        numInput.value = String(displayNumber);
        this.setFieldValue(field, this.getNumberStoreValue(field, displayNumber));
      });

      slider.addEventListener('input', () => {
        numInput.value = String(Number(slider.value));
      });
      slider.addEventListener('change', () => {
        this.setFieldValue(field, this.getNumberStoreValue(field, Number(slider.value)));
      });

      controlWrap.append(slider, numInput);
    } else if (field.type === 'select') {
      const wrapper = document.createElement('div');
      applyStyles(wrapper, {
        position: 'relative',
        minWidth: '140px',
      });

      const selectedLabel = document.createElement('span');
      const options = field.options ?? [];
      const currentOpt = options.find((o) => o.value === String(current ?? ''));
      selectedLabel.textContent = currentOpt?.label ?? options[0]?.label ?? '';

      const arrow = document.createElement('span');
      arrow.textContent = '▾';
      arrow.style.color = uiTheme.textDim;

      const btn = document.createElement('button');
      btn.type = 'button';
      applyStyles(btn, {
        width: '100%',
        height: '36px',
        border: `1px solid ${uiTheme.borderMuted}`,
        borderRadius: '10px',
        background: 'rgba(12, 19, 38, 0.78)',
        color: uiTheme.text,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        padding: '0 10px',
        cursor: 'pointer',
        fontSize: '12px',
        boxSizing: 'border-box',
      });
      btn.append(selectedLabel, arrow);

      const menu = document.createElement('div');
      applyStyles(menu, {
        position: 'absolute',
        top: '40px',
        left: '0',
        right: '0',
        border: `1px solid ${uiTheme.border}`,
        borderRadius: '10px',
        background: 'rgba(14, 21, 43, 0.94)',
        boxShadow: '0 10px 28px rgba(0,0,0,0.36)',
        padding: '4px',
        display: 'none',
        zIndex: '30',
      });

      for (const opt of options) {
        const item = document.createElement('button');
        item.type = 'button';
        item.textContent = opt.label;
        applyStyles(item, {
          width: '100%',
          height: '30px',
          border: 'none',
          borderRadius: '8px',
          background: 'transparent',
          color: uiTheme.textMuted,
          textAlign: 'left',
          padding: '0 8px',
          cursor: 'pointer',
          fontSize: '12px',
        });
        item.addEventListener('click', () => {
          selectedLabel.textContent = opt.label;
          menu.style.display = 'none';
          this.setFieldValue(field, opt.value);
        });
        menu.appendChild(item);
      }

      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
      });

      document.addEventListener('click', (event) => {
        if (!wrapper.contains(event.target as Node)) {
          menu.style.display = 'none';
        }
      });

      wrapper.append(btn, menu);
      controlWrap.appendChild(wrapper);
    }

    container.append(label, controlWrap);
    return container;
  }

  private createToggle(initial: boolean, onChange: (value: boolean) => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'switch');

    applyStyles(button, {
      width: '46px',
      height: '26px',
      borderRadius: '999px',
      border: `1px solid ${uiTheme.borderMuted}`,
      background: initial ? 'rgba(130, 167, 255, 0.42)' : 'rgba(255,255,255,0.08)',
      cursor: 'pointer',
      padding: '2px',
      boxSizing: 'border-box',
      position: 'relative',
      transition: 'background 120ms ease-out',
    });

    const knob = document.createElement('span');
    applyStyles(knob, {
      width: '20px',
      height: '20px',
      borderRadius: '999px',
      background: '#e8f2ff',
      display: 'block',
      transition: 'transform 120ms ease-out',
      boxShadow: '0 2px 8px rgba(0,0,0,0.28)',
    });
    button.appendChild(knob);

    const render = (checked: boolean): void => {
      button.setAttribute('aria-checked', checked ? 'true' : 'false');
      button.style.background = checked ? 'rgba(130, 167, 255, 0.42)' : 'rgba(255,255,255,0.08)';
      knob.style.transform = checked ? 'translateX(20px)' : 'translateX(0)';
    };

    let checked = initial;
    render(checked);

    button.addEventListener('click', () => {
      checked = !checked;
      render(checked);
      onChange(checked);
    });

    return button;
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
      this.draftConfig.nonAiReplies = {
        ...this.draftConfig.nonAiReplies,
        [replyKey]: String(value),
      };
      this.markDirtyAndRefresh();
      return;
    }

    const topLevelKey = key as keyof IConfig;
    if (topLevelKey === 'aiApiUrl' && typeof value === 'string') {
      value = this.normalizeAiApiUrl(value);
    }
    (this.draftConfig as unknown as Record<string, unknown>)[topLevelKey as string] = value;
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
    if (!this.statusText || !this.saveButton || !this.botToggleButton) {
      return;
    }

    const hint = this.getSaveHint();
    this.statusText.textContent = hint;
    this.statusText.style.color = this.isDirty ? uiTheme.warn : uiTheme.textDim;
    this.saveButton.disabled = !this.isDirty;
    this.saveButton.style.opacity = this.isDirty ? '1' : '0.55';

    const isEnabled = isRuntimeEnabled();
    this.botToggleButton.textContent = isEnabled ? '暂停机器人' : '启动机器人';
    this.botToggleButton.style.background = isEnabled
      ? 'linear-gradient(145deg, rgba(255,94,94,0.28), rgba(200,60,60,0.16))'
      : 'linear-gradient(145deg, rgba(50,213,127,0.28), rgba(30,170,90,0.16))';
    this.botToggleButton.style.borderColor = isEnabled ? uiTheme.danger : uiTheme.positive;
  }

  private async handleSave(): Promise<void> {
    if (!this.isDirty) {
      return;
    }
    if (!(await this.canSaveCurrentDraft())) {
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

  private async handleBotToggle(): Promise<void> {
    const isEnabled = isRuntimeEnabled();

    if (!isEnabled) {
      const { robotName, streamerName } = loadIdentity();
      if (!robotName || !streamerName) {
        await this.prompt.alert('正在读取直播间信息，请稍后', {
          title: '请等待',
          confirmText: '知道了',
        });
        return;
      }

      if (this.isLiveEnded()) {
        await this.prompt.alert('直播已结束，无法启动机器人。', {
          title: '直播已结束',
          confirmText: '知道了',
        });
        return;
      }
    }

    if (!this.isDirty) {
      setRuntimeEnabled(!isEnabled);
      this.syncFooterState();
      return;
    }

    const result = await this.prompt.confirm(
      '当前有未保存的配置修改，请选择操作：',
      {
        title: '切换机器人状态',
        confirmText: '保存修改',
        cancelText: '丢弃修改',
      },
    );

    if (result) {
      if (!(await this.canSaveCurrentDraft())) {
        this.syncFooterState();
        return;
      }
      saveConfigPartial(this.draftConfig);
      this.savedConfig = this.cloneConfig(this.draftConfig);
      this.isDirty = false;
      this.aiTestState = 'idle';
      this.aiTestMessage = '未测试';
      setRuntimeEnabled(!isEnabled);
    } else {
      this.draftConfig = this.cloneConfig(this.savedConfig);
      this.isDirty = false;
      this.aiTestState = 'idle';
      this.aiTestMessage = '未测试';
      setRuntimeEnabled(!isEnabled);
    }

    this.syncFooterState();
    this.refreshActiveCategory();
  }

  private isLiveEnded(): boolean {
    return (document.body.textContent ?? '').includes('直播已结束');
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

  protected override async beforeMinimize(): Promise<boolean> {
    if (!this.isDirty) {
      return true;
    }
    const shouldDiscard = await this.prompt.confirm('当前有未保存修改，确认放弃并关闭设置面板吗？', {
      title: '关闭设置',
      confirmText: '放弃修改',
      cancelText: '继续编辑',
    });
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
    donateBtn.textContent = '请我喝杯咖啡';
    styleActionButton(donateBtn, 'accent');
    donateBtn.style.width = '100%';
    donateBtn.style.height = '32px';
    donateBtn.addEventListener('click', () => {
      window.open('https://www.afdian.com/a/tanmusong', '_blank');
    });
    this.leftNav.appendChild(donateBtn);
  }

  private createAiTestRow(): HTMLElement {
    const wrapper = document.createElement('div');
    applyStyles(wrapper, {
      marginTop: '8px',
      padding: '10px',
      background: 'rgba(255,255,255,0.04)',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '10px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '8px',
      minHeight: '52px',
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
    this.aiTestButton.textContent = '测试连接';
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
      const level = await this.aiService.probeThinkingLevel(this.getAiSnapshot(this.draftConfig));
      this.draftConfig.aiThinkingLevel = level;
      saveConfigPartial({ aiThinkingLevel: level });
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
      aiApiType: cfg.aiApiType,
      aiModel: cfg.aiModel,
      aiApiUrl: cfg.aiApiUrl,
      aiApiKey: cfg.aiApiKey,
      aiThinkingLevel: cfg.aiThinkingLevel,
    };
  }

  private isAiConfigDirty(): boolean {
    const draft = this.getAiSnapshot(this.draftConfig);
    const saved = this.getAiSnapshot(this.savedConfig);
    return (
      draft.aiEnabled !== saved.aiEnabled ||
      draft.aiApiType !== saved.aiApiType ||
      draft.aiModel !== saved.aiModel ||
      draft.aiApiUrl !== saved.aiApiUrl ||
      draft.aiApiKey !== saved.aiApiKey
    );
  }

  private invalidateAiTestIfNeeded(key: keyof IConfig): void {
    if (
      key !== 'aiEnabled' &&
      key !== 'aiApiType' &&
      key !== 'aiModel' &&
      key !== 'aiApiUrl' &&
      key !== 'aiApiKey'
    ) {
      return;
    }
    this.aiTestState = 'idle';
    this.aiTestMessage = '未测试';
    this.updateAiTestUi();
  }

  private async canSaveCurrentDraft(): Promise<boolean> {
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
    this.aiTestMessage = '请先完成 AI 连接测试并通过，再保存模型配置';
    this.updateAiTestUi();
    await this.prompt.alert('AI 模型配置已修改，请先执行并通过连接测试后再保存。', {
      title: '保存失败',
      confirmText: '知道了',
    });
    return false;
  }

  private getSaveHint(): string {
    const currentCategory = configSchema[this.activeCategoryIndex];
    if (currentCategory?.id === 'about') {
      return '';
    }
    if (!this.isDirty) {
      return '已保存';
    }
    if (this.isAiConfigDirty() && this.draftConfig.aiEnabled && this.aiTestState !== 'passed') {
      return 'AI配置已修改，需测试通过后保存';
    }
    return '有未保存修改';
  }

  private normalizeAiApiUrl(input: string): string {
    return input
      .trim()
      .replace(/\/+$/, '')
      .replace(/\/(chat\/completions|messages)$/i, '');
  }

  private keepEmojiOnly(input: string): string {
    const chars = Array.from(input);
    const filtered = chars.filter((char) => this.isEmojiChar(char));
    return filtered.join('');
  }

  private isEmojiChar(char: string): boolean {
    if (!char) {
      return false;
    }
    return /\p{Extended_Pictographic}/u.test(char);
  }

  private createIcon(name: IconName, size = 14): HTMLSpanElement {
    const icon = document.createElement('span');
    applyStyles(icon, {
      width: `${size}px`,
      height: `${size}px`,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: uiTheme.accent,
      flexShrink: '0',
      opacity: '0.95',
    });
    icon.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 22 20" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]}</svg>`;
    return icon;
  }

  private resolveReadonlyValue(value: string): string {
    if (value === 'config:robotName') {
      return loadIdentity().robotName || '读取中';
    }
    if (value === 'config:streamerName') {
      return loadIdentity().streamerName || '读取中';
    }
    return value;
  }

  private createStreamerConfigList(): HTMLElement {
    const list = listStreamerConfigs();
    const currentRoomId = getRoomId();
    const container = document.createElement('div');
    applyStyles(container, {
      display: 'grid',
      gap: '10px',
    });

    const hasSavedForCurrent = currentRoomId && list.some((item) => item.roomId === currentRoomId);

    if (currentRoomId && !hasSavedForCurrent) {
      const fakeRow = document.createElement('div');
      applyStyles(fakeRow, {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        padding: '10px',
        border: `1px solid ${uiTheme.borderMuted}`,
        borderRadius: '10px',
        background: 'rgba(30, 80, 180, 0.12)',
      });

      const fakeLeft = document.createElement('div');
      fakeLeft.style.minWidth = '0';
      const fakeTitleRow = document.createElement('div');
      fakeTitleRow.style.display = 'flex';
      fakeTitleRow.style.alignItems = 'center';
      fakeTitleRow.style.gap = '8px';

      const fakeTitle = document.createElement('div');
      fakeTitle.textContent = loadIdentity().streamerName || `直播间 #${currentRoomId}`;
      applyStyles(fakeTitle, {
        color: uiTheme.text,
        fontSize: '13px',
        fontWeight: '600',
      });
      fakeTitleRow.appendChild(fakeTitle);

      const fakeDetail = document.createElement('div');
      const fakeRoomUrl = this.draftConfig.roomUrl;
      if (fakeRoomUrl) {
        const fakeRoomId = fakeRoomUrl.replace('https://live.douyin.com/', '');
        const fakeLink = document.createElement('a');
        fakeLink.textContent = `直播间 #${fakeRoomId}`;
        fakeLink.href = fakeRoomUrl;
        fakeLink.target = '_blank';
        fakeLink.rel = 'noreferrer';
        applyStyles(fakeLink, {
          color: uiTheme.info,
          fontSize: '11px',
          marginTop: '4px',
          textDecoration: 'none',
          cursor: 'pointer',
        });
        fakeLink.addEventListener('mouseenter', () => { fakeLink.style.textDecoration = 'underline'; });
        fakeLink.addEventListener('mouseleave', () => { fakeLink.style.textDecoration = 'none'; });
        fakeDetail.append(fakeLink);
      } else {
        fakeDetail.textContent = '未绑定直播间';
        applyStyles(fakeDetail, {
          color: uiTheme.textDim,
          fontSize: '11px',
          marginTop: '4px',
        });
      }
      fakeLeft.append(fakeTitleRow, fakeDetail);
      fakeRow.appendChild(fakeLeft);
      fakeRow.appendChild(this.createActiveIndicator());
      container.appendChild(fakeRow);
    }

    if (!list.length && !(currentRoomId && !hasSavedForCurrent)) {
      const hint = document.createElement('div');
      hint.textContent = '目前尚未保存任何主播绑定配置。';
      applyStyles(hint, {
        color: uiTheme.textDim,
        fontSize: '12px',
      });
      container.appendChild(hint);
      return container;
    }

    const sorted = [...list].sort((a, b) => {
      const aActive = Boolean(currentRoomId && a.roomId === currentRoomId);
      const bActive = Boolean(currentRoomId && b.roomId === currentRoomId);
      if (aActive !== bActive) return aActive ? -1 : 1;
      return a.streamerName.localeCompare(b.streamerName);
    });

    sorted.forEach(({ roomId, streamerName, config }) => {
      const isActive = Boolean(currentRoomId && roomId === currentRoomId);
      const row = document.createElement('div');
      applyStyles(row, {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        padding: '10px',
        border: `1px solid ${uiTheme.borderMuted}`,
        borderRadius: '10px',
        background: isActive ? 'rgba(30, 80, 180, 0.12)' : 'rgba(255,255,255,0.04)',
      });

      const left = document.createElement('div');
      left.style.minWidth = '0';
      const titleRow = document.createElement('div');
      titleRow.style.display = 'flex';
      titleRow.style.alignItems = 'center';
      titleRow.style.gap = '8px';

      const title = document.createElement('div');
      title.textContent = streamerName;
      applyStyles(title, {
        color: uiTheme.text,
        fontSize: '13px',
        fontWeight: '600',
      });
      titleRow.appendChild(title);

      const detail = document.createElement('div');
      const roomUrl = (config as Record<string, unknown>).roomUrl as string | undefined;
      if (roomUrl) {
        const roomId = roomUrl.replace('https://live.douyin.com/', '');
        const link = document.createElement('a');
        link.textContent = `直播间 #${roomId}`;
        link.href = roomUrl;
        link.target = '_blank';
        link.rel = 'noreferrer';
        applyStyles(link, {
          color: uiTheme.info,
          fontSize: '11px',
          marginTop: '4px',
          textDecoration: 'none',
          cursor: 'pointer',
        });
        link.addEventListener('mouseenter', () => { link.style.textDecoration = 'underline'; });
        link.addEventListener('mouseleave', () => { link.style.textDecoration = 'none'; });
        detail.append(link);
      } else {
        detail.textContent = '未绑定直播间';
        applyStyles(detail, {
          color: uiTheme.textDim,
          fontSize: '11px',
          marginTop: '4px',
        });
      }
      left.append(titleRow, detail);

      const actions = document.createElement('div');
      applyStyles(actions, {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flexShrink: '0',
      });

      if (isActive) {
        actions.appendChild(this.createActiveIndicator());

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.textContent = '删除';
        styleActionButton(removeBtn);
        removeBtn.disabled = true;
        removeBtn.style.opacity = '0.35';
        removeBtn.style.cursor = 'not-allowed';
        actions.appendChild(removeBtn);
      } else {
        const applyBtn = document.createElement('button');
        applyBtn.type = 'button';
        applyBtn.textContent = '应用到当前主播';
        styleActionButton(applyBtn, 'accent');
        applyBtn.addEventListener('click', () => {
          void this.handleApplyStreamerConfig(roomId, config);
        });
        actions.appendChild(applyBtn);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.textContent = '删除';
        styleActionButton(removeBtn);
        removeBtn.addEventListener('click', async () => {
          const confirmed = await this.prompt.confirm(`确认删除主播配置「${streamerName}」？`, {
            title: '删除配置',
            confirmText: '删除',
            cancelText: '取消',
          });
          if (!confirmed) {
            return;
          }
          deleteStreamerConfig(roomId);
          this.refreshActiveCategory();
        });
        actions.appendChild(removeBtn);
      }

      row.append(left, actions);
      container.appendChild(row);
    });

    return container;
  }

  private createActiveIndicator(): HTMLElement {
    const wrapper = document.createElement('div');
    applyStyles(wrapper, {
      display: 'flex',
      alignItems: 'center',
      gap: '5px',
      flexShrink: '0',
    });
    const dot = document.createElement('span');
    applyStyles(dot, {
      width: '10px',
      height: '10px',
      borderRadius: '50%',
      background: uiTheme.positive,
      boxShadow: `0 0 6px ${uiTheme.positive}`,
    });
    const label = document.createElement('span');
    label.textContent = '生效中';
    applyStyles(label, {
      color: uiTheme.positive,
      fontSize: '11px',
      fontWeight: '600',
      whiteSpace: 'nowrap',
    });
    wrapper.append(dot, label);
    return wrapper;
  }

  private async handleApplyStreamerConfig(sourceRoomId: string, sourceConfig: Partial<IConfig>): Promise<void> {
    const currentRoomId = getRoomId();
    const currentStreamer = loadIdentity().streamerName;
    const isCurrent = Boolean(currentRoomId && sourceRoomId === currentRoomId);

    const confirmed = await this.prompt.confirm(
      isCurrent
        ? `确认使用该配置覆盖当前生效配置？`
        : `确认将该配置应用到当前主播「${currentStreamer ?? '未知'}」？`,
      {
        title: '应用配置',
        confirmText: '确认应用',
        cancelText: '取消',
      },
    );
    if (!confirmed) {
      return;
    }

    const targetRoomId = currentRoomId ?? sourceRoomId;
    const skip = new Set(['streamerName', 'roomUrl']);
    const restConfig = Object.fromEntries(
      Object.entries(sourceConfig as Record<string, unknown>).filter(([k]) => !skip.has(k)),
    );
    saveStreamerConfig(targetRoomId, restConfig as Partial<IConfig>);
    const refreshed = loadConfig();
    this.savedConfig = this.cloneConfig(refreshed);
    this.draftConfig = this.cloneConfig(refreshed);
    this.isDirty = false;
    this.aiTestState = 'idle';
    this.aiTestMessage = '未测试';
    this.refreshActiveCategory();
    this.syncFooterState();
  }

  private createAboutContent(): HTMLElement {
    const wrap = document.createElement('div');
    applyStyles(wrap, {
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    });

    const intro = document.createElement('div');
    applyStyles(intro, {
      padding: '12px',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '10px',
      background: 'rgba(255,255,255,0.03)',
    });
    intro.innerHTML =
      `<div style="font-weight:600;color:${uiTheme.text};margin-bottom:8px;">介绍</div>` +
      `<div style="font-size:12px;color:${uiTheme.textMuted};line-height:1.6;">LiveBot 用于抖音直播间事件监听与自动互动回复，覆盖欢迎、点赞、礼物、聊天等能力。<br/>仅用于学习与技术交流，请勿用于商业用途或任何违反平台规则与法律法规的场景。<br/>有问题联系 <span class="lb-contact-link"></span></div>`;
    const contactLink = intro.querySelector<HTMLElement>('.lb-contact-link');
    if (contactLink) {
      const a = document.createElement('a');
      a.href = 'https://www.douyin.com/user/MS4wLjABAAAAFUive0qpYH2_cLaEnWOUsnTGKWTZ_4u0ZaS-YobOfzY';
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.textContent = '#小助理';
      a.style.cssText = `color:${uiTheme.info};text-decoration:none;cursor:pointer;`;
      a.addEventListener('mouseenter', () => { a.style.textDecoration = 'underline'; });
      a.addEventListener('mouseleave', () => { a.style.textDecoration = 'none'; });
      contactLink.replaceWith(a);
    }

    const plan = document.createElement('div');
    applyStyles(plan, {
      padding: '12px',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '10px',
      background: 'rgba(255,255,255,0.03)',
      fontSize: '12px',
      color: uiTheme.textMuted,
      lineHeight: '1.8',
    });
    plan.innerHTML =
      `<div style="font-weight:600;color:${uiTheme.text};margin-bottom:8px;">计划列表</div>` +
      this.createPlanRow(true, '进场欢迎消息') +
      this.createPlanRow(true, '点赞感谢消息') +
      this.createPlanRow(true, '感谢礼物消息') +
      this.createPlanRow(true, '机器人聊天') +
      this.createPlanRow(true, 'AI 模型接入') +
      this.createPlanRow(true, 'AI 性格统一') +
      this.createPlanRow(true, '主播信息适配') +
      this.createPlanRow(false, '轮播消息');

    const buddy = document.createElement('div');
    applyStyles(buddy, {
      padding: '12px',
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '10px',
      background: 'rgba(255,255,255,0.03)',
    });
    buddy.innerHTML =
      `<div style="font-weight:600;color:${uiTheme.text};margin-bottom:8px;">播伴 · 桌面端场控</div>` +
      `<div style="font-size:12px;color:${uiTheme.textMuted};line-height:1.6;">播伴是一款自动化抖音直播场控机器人，支持无人值守：开播自动进场工作，下播自动待机，全程无需人工干预。<br/><span class="lb-buddy-link"></span></div>`;
    const buddyLink = buddy.querySelector<HTMLElement>('.lb-buddy-link');
    if (buddyLink) {
      const a = document.createElement('a');
      a.href = 'https://github.com/TanMusong/live-buddy';
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.textContent = '访问 GitHub 下载';
      a.style.cssText = `color:${uiTheme.info};text-decoration:none;cursor:pointer;font-weight:600;`;
      a.addEventListener('mouseenter', () => { a.style.textDecoration = 'underline'; });
      a.addEventListener('mouseleave', () => { a.style.textDecoration = 'none'; });
      buddyLink.replaceWith(a);
    }

    wrap.append(intro, buddy, plan);
    return wrap;
  }

  private createPlanRow(done: boolean, text: string): string {
    const icon = done
      ? `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style="display:block"><circle cx="7" cy="7" r="6" fill="rgba(117,221,176,0.2)" stroke="${uiTheme.positive}" stroke-width="1.2"/><path d="M4.2 7.2 6.1 9.1 9.8 5.2" fill="none" stroke="${uiTheme.positive}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
      : `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style="display:block"><circle cx="7" cy="7" r="6" fill="rgba(130,167,255,0.16)" stroke="${uiTheme.info}" stroke-width="1.2"/><path d="M7 4.2v3.1l2.1 1.2" fill="none" stroke="${uiTheme.info}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    return `<div style="display:flex;align-items:center;gap:8px;margin:6px 0;">${icon}<span>${text}</span></div>`;
  }
}
