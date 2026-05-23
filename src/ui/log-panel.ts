import { LogLevel } from '../shared/log-types';
import { FloatingPanel } from './floating-panel';
import { applyStyles, styleActionButton, styleSelect, uiTheme } from './styles';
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
    [LogLevel.TRACE]: uiTheme.info,
    [LogLevel.INFO]: uiTheme.positive,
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
    private floatingFollowBtn?: HTMLButtonElement;
    private floatingClearBtn?: HTMLButtonElement;
    private countField?: HTMLSpanElement;
    private moduleSelector?: HTMLSelectElement;
    private levelButtons: Partial<Record<LogLevel, HTMLButtonElement>> = {};

    protected get title(): string {
        return '日志';
    }

    public constructor(manager: UIManager) {
        super('log-panel', manager, {
            left: 14,
            top: 18,
            width: 520,
            height: 340,
            minimized: false,
            zIndex: 1100,
        });
    }

    public appendLog(level: LogLevel, module: LogModule, message: string, args: unknown[] = []): void {
        const timestamp = this.formatTimestamp(new Date());
        const content = message;
        const details = args.length ? args.map((item) => this.formatDetail(item)).join(' ') : null;
        const entry = this.createEntry(timestamp, level, module, content, details);
        this.entries.push(entry);
        this.logContainer.appendChild(entry.element);
        this.updateEntryVisibility(entry);
        if (this.autoFollow) {
            this.logContainer.scrollTop = this.logContainer.scrollHeight;
        }
        this.updateCount();
    }

    public setAutoFollow(value: boolean): void {
        this.autoFollow = value;
        if (this.floatingFollowBtn) {
            this.floatingFollowBtn.style.display = value ? 'none' : 'flex';
        }
        if (value) {
            this.logContainer.scrollTop = this.logContainer.scrollHeight;
        }
    }

    public getEntryCount(): number {
        return this.entries.length;
    }

    protected renderBody(): HTMLElement {
        const container = document.createElement('div');
        applyStyles(container, {
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            height: '100%',
            minHeight: '0',
        });

        const toolbar = document.createElement('div');
        applyStyles(toolbar, {
            display: 'grid',
            gridTemplateColumns: 'auto 1fr',
            columnGap: '10px',
            rowGap: '8px',
            alignItems: 'center',
            padding: '8px',
            background: uiTheme.surfaceMuted,
            border: `1px solid ${uiTheme.borderMuted}`,
            borderRadius: '6px',
        });

        // Module selector
        const moduleSelectorRow = document.createElement('div');
        applyStyles(moduleSelectorRow, {
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
        });

        const moduleLabel = document.createElement('span');
        moduleLabel.textContent = '模块:';
        applyStyles(moduleLabel, {
            color: uiTheme.textMuted,
            fontSize: '11px',
            whiteSpace: 'nowrap',
        });

        this.moduleSelector = document.createElement('select');
        styleSelect(this.moduleSelector);

        for (const option of MODULE_OPTIONS) {
            const optEl = document.createElement('option');
            optEl.value = option.value ?? '';
            optEl.textContent = option.label;
            this.moduleSelector.appendChild(optEl);
        }

        this.moduleSelector.addEventListener('change', () => {
            this.selectedModule = this.moduleSelector!.value === '' ? null : (this.moduleSelector!.value as LogModule);
            this.entries.forEach((entry) => this.updateEntryVisibility(entry));
        });

        moduleSelectorRow.append(moduleLabel, this.moduleSelector);

        // Level toggles and controls row
        const controlsRow = document.createElement('div');
        applyStyles(controlsRow, {
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexWrap: 'wrap',
        });

        const traceButton = this.createLevelToggle(LogLevel.TRACE);
        const infoButton = this.createLevelToggle(LogLevel.INFO);
        const warnButton = this.createLevelToggle(LogLevel.WARN);
        const errorButton = this.createLevelToggle(LogLevel.ERROR);

        this.countField = document.createElement('span');
        this.countField.style.color = uiTheme.textDim;
        this.countField.style.fontSize = '11px';
        this.countField.textContent = '0 entries';
        this.countField.style.marginLeft = 'auto';

        // Keep toolbar focused on filters only; floating buttons added below
        controlsRow.append(traceButton, infoButton, warnButton, errorButton, this.countField);

        toolbar.append(moduleSelectorRow, controlsRow);

        applyStyles(this.logContainer, {
            flex: '1',
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '8px 8px 48px',
            border: `1px solid ${uiTheme.borderMuted}`,
            background: 'rgba(8, 9, 10, 0.48)',
            borderRadius: '6px',
            fontSize: '11px',
            lineHeight: '1.4',
            wordBreak: 'break-word',
            minHeight: '0',
            boxSizing: 'border-box',
        });
        this.logContainer.addEventListener('scroll', () => this.onScroll());

        // Make content relative so floating controls can be absolutely positioned
        this.content.style.position = 'relative';

        container.append(toolbar, this.logContainer);

        // create floating action buttons (Follow / Clear)
        this.createFloatingButtons();

        return container;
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
            padding: '7px 8px',
            marginBottom: '6px',
            whiteSpace: 'pre-wrap',
            fontSize: '11px',
            lineHeight: '1.45',
            border: `1px solid ${uiTheme.borderMuted}`,
            borderLeft: `3px solid ${LEVEL_STYLES[level]}`,
            borderRadius: '6px',
            background: 'rgba(255,255,255,0.035)',
            color: uiTheme.text,
        });

        const timestampNode = document.createElement('span');
        timestampNode.className = 'log-timestamp';
        timestampNode.style.color = uiTheme.textDim;
        timestampNode.textContent = `[${timestamp}] `;

        const moduleNode = document.createElement('span');
        moduleNode.textContent = module ? `[${module}] ` : '';
        moduleNode.style.color = uiTheme.textMuted;
        moduleNode.style.fontSize = '10px';

        const label = document.createElement('span');
        label.textContent = `[${level}] `;
        label.style.color = LEVEL_STYLES[level];
        label.style.fontWeight = '700';

        const primary = document.createElement('span');
        primary.textContent = content;

        entryElement.append(timestampNode, moduleNode, label, primary);
        if (details) {
            const detailNode = document.createElement('div');
            detailNode.textContent = details;
            detailNode.style.color = uiTheme.textMuted;
            detailNode.style.marginTop = '2px';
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
        this.updateCount();
    }

    private onScroll(): void {
        const threshold = 12;
        const position = this.logContainer.scrollTop + this.logContainer.clientHeight;
        const bottom = this.logContainer.scrollHeight;
        const atBottom = bottom - position <= threshold;
        this.autoFollow = atBottom;
        if (this.floatingFollowBtn) {
            this.floatingFollowBtn.style.display = atBottom ? 'none' : 'flex';
        }
    }

    private createFloatingButtons(): void {
        // wrapper in bottom-right of panel content
        const wrapper = document.createElement('div');
        applyStyles(wrapper, {
            position: 'absolute',
            right: '10px',
            bottom: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            zIndex: '20',
        });

        const makeBtn = (label: string, title: string): HTMLButtonElement => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.title = title;
            btn.textContent = label;
            styleActionButton(btn, 'accent');
            btn.style.width = '40px';
            btn.style.padding = '0';
            btn.style.boxShadow = '0 10px 26px rgba(0,0,0,0.28)';
            return btn;
        };

        this.floatingFollowBtn = makeBtn('↓', '回到底部并跟随');
        this.floatingFollowBtn.style.display = this.autoFollow ? 'none' : 'flex';
        this.floatingFollowBtn.addEventListener('click', () => {
            // smooth scroll to bottom then re-enable follow
            this.logContainer.scrollTo({ top: this.logContainer.scrollHeight, behavior: 'smooth' });
            setTimeout(() => this.setAutoFollow(true), 300);
        });

        this.floatingClearBtn = makeBtn('清', '清空日志');
        this.floatingClearBtn.addEventListener('click', () => this.clearLogs());

        wrapper.append(this.floatingFollowBtn, this.floatingClearBtn);
        this.content.appendChild(wrapper);
    }

    private updateCount(): void {
        if (!this.countField) {
            return;
        }
        this.countField.textContent = `${this.entries.length} entries`;
    }

    private createLevelToggle(level: LogLevel): HTMLButtonElement {
        const button = document.createElement('button');
        button.type = 'button';

        applyStyles(button, {
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            minWidth: '70px',
            height: '26px',
            padding: '0 8px',
            border: `1px solid ${uiTheme.borderMuted}`,
            cursor: 'pointer',
            borderRadius: '6px',
            fontSize: '10px',
            letterSpacing: '0',
        });
        button.style.background = this.levelFilterState[level]
            ? uiTheme.accentSoft
            : 'rgba(255,255,255,0.04)';

        button.style.color = this.levelFilterState[level]
            ? uiTheme.text
            : uiTheme.textMuted;

        // colored dot
        const dot = document.createElement('span');
        dot.style.width = '8px';
        dot.style.height = '8px';
        dot.style.borderRadius = '999px';
        dot.style.flexShrink = '0';

        // use your existing level color map
        dot.style.background = LEVEL_STYLES[level];

        // optional glow
        dot.style.boxShadow = `0 0 6px ${LEVEL_STYLES[level]}`;

        // label
        const label = document.createElement('span');
        label.textContent = LEVEL_LABELS[level];

        button.append(dot, label);

        button.addEventListener('click', () => {
            this.levelFilterState[level] = !this.levelFilterState[level];

            button.style.background = this.levelFilterState[level]
                ? uiTheme.accentSoft
                : 'rgba(255,255,255,0.04)';

            button.style.color = this.levelFilterState[level]
                ? uiTheme.text
                : uiTheme.textMuted;

            // dim dot when disabled
            dot.style.opacity = this.levelFilterState[level] ? '1' : '0.35';

            this.entries.forEach((entry) =>
                this.updateEntryVisibility(entry)
            );
        });

        this.levelButtons[level] = button;

        return button;
    }

    // Floating buttons are created by createFloatingButtons()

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
