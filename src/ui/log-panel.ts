import { LogLevel } from '../shared/log-types';
import { FloatingPanel } from './floating-panel';
import { applyStyles, uiTheme } from './styles';
import type { UIManager } from './ui-manager';

type LogModule = '进入' | '点赞' | '礼物' | '聊天' | null;

interface LogEntry {
  readonly id: number;
  readonly level: LogLevel;
  readonly module: LogModule;
  readonly timestamp: string;
  readonly content: string;
  readonly details: string | null;
  readonly element: HTMLDivElement;
}

const LEVEL_STYLES: Record<LogLevel, string> = {
  [LogLevel.TRACE]: uiTheme.positive,
  [LogLevel.INFO]: uiTheme.info,
  [LogLevel.WARN]: uiTheme.warn,
  [LogLevel.ERROR]: uiTheme.danger,
};

const LEVEL_LABELS: Record<LogLevel, string> = {
  [LogLevel.TRACE]: '追踪',
  [LogLevel.INFO]: '信息',
  [LogLevel.WARN]: '警告',
  [LogLevel.ERROR]: '错误',
};

const MODULE_OPTIONS: Array<{ value: LogModule; label: string }> = [
  { value: null, label: '全部' },
  { value: '进入', label: '进入' },
  { value: '点赞', label: '点赞' },
  { value: '礼物', label: '礼物' },
  { value: '聊天', label: '聊天' },
];

export class LogPanel extends FloatingPanel {
  private readonly logContainer = document.createElement('div');
  private readonly levelFilterState: Record<LogLevel, boolean> = {
    [LogLevel.TRACE]: true,
    [LogLevel.INFO]: true,
    [LogLevel.WARN]: true,
    [LogLevel.ERROR]: true,
  };

  private selectedModule: LogModule = null;
  private readonly entries: LogEntry[] = [];
  private autoFollow = true;
  private moduleSelectButton?: HTMLButtonElement;
  private moduleSelectMenu?: HTMLDivElement;
  private floatingFollowBtn?: HTMLButtonElement;
  private floatingClearBtn?: HTMLButtonElement;

  protected get title(): string {
    return '日志';
  }

  public constructor(manager: UIManager) {
    super('log-panel', manager, {
      left: 14,
      top: 18,
      width: 520,
      height: 340,
      minimized: true,
      zIndex: 1100,
    });
  }

  public appendLog(level: LogLevel, module: LogModule, message: string, args: unknown[] = []): void {
    const timestamp = this.formatTimestamp(new Date());
    const details = args.length ? args.map((item) => this.formatDetail(item)).join(' ') : null;
    const entry = this.createEntry(timestamp, level, module, message, details);
    this.entries.push(entry);
    this.logContainer.appendChild(entry.element);
    this.updateEntryVisibility(entry);
    this.updateFloatingButtonsVisibility();
    if (this.autoFollow) {
      this.logContainer.scrollTop = this.logContainer.scrollHeight;
    }
  }

  public setAutoFollow(value: boolean): void {
    this.autoFollow = value;
    if (this.floatingFollowBtn) {
      this.floatingFollowBtn.style.display = value ? 'none' : 'inline-flex';
    }
    if (value) {
      this.logContainer.scrollTop = this.logContainer.scrollHeight;
    }
  }

  public getEntryCount(): number {
    return this.entries.length;
  }

  public hideAll(): void {
    this.root.style.display = 'none';
    if (this.minimizedButton) {
      this.manager.removeMinimizedButton(this.id);
      this.minimizedButton = undefined;
    }
  }

  public showByState(): void {
    if (this.state.minimized) {
      this.root.style.display = 'none';
      if (!this.minimizedButton) {
        this.minimizedButton = this.manager.createMinimizedButton(
          this.id,
          this.title,
          () => this.restore(),
          this.state.top,
          this.state.left,
        );
      }
      return;
    }
    this.root.style.display = 'flex';
    if (this.minimizedButton) {
      this.manager.removeMinimizedButton(this.id);
      this.minimizedButton = undefined;
    }
  }

  protected renderBody(): HTMLElement {
    const container = document.createElement('div');
    applyStyles(container, {
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      height: '100%',
      minHeight: '0',
    });

    const toolbar = document.createElement('div');
    applyStyles(toolbar, {
      display: 'flex',
      gap: '8px',
      alignItems: 'center',
      padding: '2px 0',
      background: 'transparent',
      border: 'none',
      position: 'relative',
    });

    const moduleSelect = this.createModuleSelect();
    const infoButton = this.createLevelToggle(LogLevel.INFO);
    const traceButton = this.createLevelToggle(LogLevel.TRACE);
    const warnButton = this.createLevelToggle(LogLevel.WARN);
    const errorButton = this.createLevelToggle(LogLevel.ERROR);
    toolbar.append(moduleSelect, infoButton, traceButton, warnButton, errorButton);

    applyStyles(this.logContainer, {
      flex: '1',
      overflowY: 'auto',
      overflowX: 'hidden',
      padding: '10px 10px 52px',
      border: `1px solid ${uiTheme.borderMuted}`,
      background: 'rgba(8, 13, 30, 0.62)',
      borderRadius: '10px',
      fontSize: '12px',
      lineHeight: '1.55',
      wordBreak: 'break-word',
      minHeight: '0',
      boxSizing: 'border-box',
      position: 'relative',
    });
    this.logContainer.addEventListener('scroll', () => this.onScroll());

    this.content.style.position = 'relative';

    container.append(toolbar, this.logContainer);
    this.createFloatingButtons();

    return container;
  }

  private createModuleSelect(): HTMLElement {
    const wrapper = document.createElement('div');
    applyStyles(wrapper, {
      position: 'relative',
      minWidth: '96px',
    });

    this.moduleSelectButton = document.createElement('button');
    this.moduleSelectButton.type = 'button';
    applyStyles(this.moduleSelectButton, {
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

    const selectedLabel = document.createElement('span');
    selectedLabel.textContent = '全部';

    const arrow = document.createElement('span');
    arrow.textContent = '▾';
    arrow.style.color = uiTheme.textDim;

    this.moduleSelectButton.append(selectedLabel, arrow);

    this.moduleSelectMenu = document.createElement('div');
    applyStyles(this.moduleSelectMenu, {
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

    for (const option of MODULE_OPTIONS) {
      const item = document.createElement('button');
      item.type = 'button';
      item.textContent = option.label;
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
        this.selectedModule = option.value;
        selectedLabel.textContent = option.label;
        this.moduleSelectMenu!.style.display = 'none';
        this.entries.forEach((entry) => this.updateEntryVisibility(entry));
      });
      this.moduleSelectMenu.appendChild(item);
    }

    this.moduleSelectButton.addEventListener('click', (event) => {
      event.stopPropagation();
      const isOpen = this.moduleSelectMenu!.style.display === 'block';
      this.moduleSelectMenu!.style.display = isOpen ? 'none' : 'block';
    });

    document.addEventListener('click', (event) => {
      if (!wrapper.contains(event.target as Node)) {
        this.moduleSelectMenu!.style.display = 'none';
      }
    });

    wrapper.append(this.moduleSelectButton, this.moduleSelectMenu);
    return wrapper;
  }

  private createEntry(
    timestamp: string,
    level: LogLevel,
    module: LogModule,
    content: string,
    details: string | null,
  ): LogEntry {
    const entryElement = document.createElement('div');
    applyStyles(entryElement, {
      position: 'relative',
      padding: '8px 88px 8px 8px',
      marginBottom: '2px',
      whiteSpace: 'pre-wrap',
      fontSize: '12px',
      lineHeight: '1.5',
      border: 'none',
      borderRadius: '0',
      background: 'transparent',
      color: uiTheme.text,
      borderBottom: '1px solid rgba(124, 148, 206, 0.12)',
    });

    const moduleBadge = document.createElement('span');
    moduleBadge.textContent = module ?? '核心';
    applyStyles(moduleBadge, {
      position: 'absolute',
      right: '8px',
      top: '8px',
      color: uiTheme.textDim,
      fontSize: '10px',
      letterSpacing: '0.2px',
    });

    const timestampNode = document.createElement('span');
    timestampNode.className = 'log-timestamp';
    timestampNode.style.color = uiTheme.textDim;
    timestampNode.textContent = `[${timestamp}] `;

    const label = document.createElement('span');
    label.textContent = `[${level}] `;
    label.style.color = LEVEL_STYLES[level];
    label.style.fontWeight = '700';

    const primary = document.createElement('span');
    primary.textContent = content;

    entryElement.append(moduleBadge, timestampNode, label, primary);

    if (details) {
      const detailNode = document.createElement('div');
      detailNode.textContent = details;
      detailNode.style.color = uiTheme.textMuted;
      detailNode.style.marginTop = '3px';
      detailNode.style.fontSize = '10px';
      entryElement.append(detailNode);
    }

    return {
      id: Date.now() + Math.random(),
      level,
      module,
      timestamp,
      content,
      details,
      element: entryElement,
    };
  }

  private updateEntryVisibility(entry: LogEntry): void {
    const levelMatch = this.levelFilterState[entry.level];
    const moduleMatch = this.selectedModule === null || entry.module === this.selectedModule;
    entry.element.style.display = levelMatch && moduleMatch ? 'block' : 'none';
  }

  private clearLogs(): void {
    this.entries.length = 0;
    this.logContainer.textContent = '';
    if (this.floatingClearBtn) {
      this.floatingClearBtn.style.display = 'none';
    }
  }

  private onScroll(): void {
    const threshold = 12;
    const position = this.logContainer.scrollTop + this.logContainer.clientHeight;
    const bottom = this.logContainer.scrollHeight;
    const atBottom = bottom - position <= threshold;
    this.autoFollow = atBottom;
    if (this.floatingFollowBtn) {
      this.floatingFollowBtn.style.display = atBottom ? 'none' : 'inline-flex';
    }
  }

  private updateFloatingButtonsVisibility(): void {
    if (this.floatingClearBtn) {
      this.floatingClearBtn.style.display = this.entries.length > 0 ? 'inline-flex' : 'none';
    }
  }

  private createFloatingButtons(): void {
    const wrapper = document.createElement('div');
    applyStyles(wrapper, {
      position: 'absolute',
      right: '12px',
      bottom: '12px',
      display: 'flex',
      gap: '8px',
      zIndex: '20',
    });

    const makeBtn = (title: string, iconSvg: string): HTMLButtonElement => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = title;
      btn.setAttribute('aria-label', title);
      btn.innerHTML = iconSvg;
      applyStyles(btn, {
        width: '34px',
        height: '34px',
        border: `1px solid ${uiTheme.borderMuted}`,
        borderRadius: '999px',
        background: 'rgba(14, 22, 42, 0.8)',
        color: uiTheme.text,
        padding: '0',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        boxShadow: '0 8px 22px rgba(0,0,0,0.26)',
      });
      return btn;
    };

    this.floatingFollowBtn = makeBtn(
      '回到底部并跟随',
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v10"/><path d="m8 11 4 4 4-4"/><path d="M5 19h14"/></svg>',
    );
    this.floatingFollowBtn.style.display = this.autoFollow ? 'none' : 'inline-flex';
    this.floatingFollowBtn.addEventListener('click', () => {
      this.logContainer.scrollTo({ top: this.logContainer.scrollHeight, behavior: 'smooth' });
      setTimeout(() => this.setAutoFollow(true), 300);
    });

    this.floatingClearBtn = makeBtn(
      '清空日志',
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 4h6"/><path d="m7 7 1 11h8l1-11"/><path d="M10 10v6"/><path d="M14 10v6"/></svg>',
    );
    this.floatingClearBtn.addEventListener('click', () => this.clearLogs());

    wrapper.append(this.floatingFollowBtn, this.floatingClearBtn);
    this.content.appendChild(wrapper);
    this.updateFloatingButtonsVisibility();
  }

  private createLevelToggle(level: LogLevel): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';

    applyStyles(button, {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      minWidth: '78px',
      height: '36px',
      padding: '0 12px',
      border: `1px solid ${uiTheme.borderMuted}`,
      cursor: 'pointer',
      borderRadius: '10px',
      fontSize: '13px',
      letterSpacing: '0.2px',
    });

    const renderState = (): void => {
      button.style.background = this.levelFilterState[level] ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)';
      button.style.color = this.levelFilterState[level] ? uiTheme.text : uiTheme.textMuted;
    };

    const dot = document.createElement('span');
    dot.style.width = '12px';
    dot.style.height = '12px';
    dot.style.borderRadius = '50%';
    dot.style.flexShrink = '0';
    dot.style.background = LEVEL_STYLES[level];
    dot.style.boxShadow = `0 0 6px ${LEVEL_STYLES[level]}`;

    const label = document.createElement('span');
    label.textContent = LEVEL_LABELS[level];

    button.append(dot, label);
    renderState();

    button.addEventListener('click', () => {
      this.levelFilterState[level] = !this.levelFilterState[level];
      dot.style.opacity = this.levelFilterState[level] ? '1' : '0.35';
      renderState();
      this.entries.forEach((entry) => this.updateEntryVisibility(entry));
    });

    return button;
  }

  private formatTimestamp(date: Date): string {
    const pad = (value: number): string => String(value).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  private formatDetail(value: unknown): string {
    if (typeof value === 'string') {
      return value;
    }
    try {
      return JSON.stringify(value, null, 0);
    } catch {
      return String(value);
    }
  }
}
