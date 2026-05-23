import { LogLevel } from '../shared/log-types';
import { FloatingPanel } from './floating-panel';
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
    [LogLevel.TRACE]: '#1c8af7',
    [LogLevel.INFO]: '#3ac868 ',
    [LogLevel.WARN]: '#fcc630',
    [LogLevel.ERROR]: '#f74c42',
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
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.gap = '10px';
        container.style.height = '100%';

        const toolbar = document.createElement('div');
        toolbar.style.display = 'grid';
        toolbar.style.gridTemplateColumns = 'auto 1fr';
        toolbar.style.columnGap = '10px';
        toolbar.style.rowGap = '8px';
        toolbar.style.alignItems = 'center';

        // Module selector
        const moduleSelectorRow = document.createElement('div');
        moduleSelectorRow.style.display = 'flex';
        moduleSelectorRow.style.alignItems = 'center';
        moduleSelectorRow.style.gap = '6px';

        const moduleLabel = document.createElement('span');
        moduleLabel.textContent = '模块:';
        moduleLabel.style.color = '#94a3b8';
        moduleLabel.style.fontSize = '11px';
        moduleLabel.style.whiteSpace = 'nowrap';

        this.moduleSelector = document.createElement('select');
        this.moduleSelector.style.padding = '4px 8px';
        this.moduleSelector.style.background = 'rgba(14, 17, 22, 0.9)';
        this.moduleSelector.style.color = '#d8dee9';
        this.moduleSelector.style.border = '1px solid rgba(255,255,255,0.08)';
        this.moduleSelector.style.fontSize = '11px';
        this.moduleSelector.style.cursor = 'pointer';
        this.moduleSelector.style.borderRadius = '0';
        this.moduleSelector.style.outline = 'none';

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
        controlsRow.style.display = 'flex';
        controlsRow.style.alignItems = 'center';
        controlsRow.style.gap = '6px';
        controlsRow.style.flexWrap = 'wrap';

        const traceButton = this.createLevelToggle(LogLevel.TRACE);
        const infoButton = this.createLevelToggle(LogLevel.INFO);
        const warnButton = this.createLevelToggle(LogLevel.WARN);
        const errorButton = this.createLevelToggle(LogLevel.ERROR);

        this.countField = document.createElement('span');
        this.countField.style.color = '#94a3b8';
        this.countField.style.fontSize = '11px';
        this.countField.textContent = '0 entries';
        this.countField.style.marginLeft = 'auto';

        // Keep toolbar focused on filters only; floating buttons added below
        controlsRow.append(traceButton, infoButton, warnButton, errorButton, this.countField);

        toolbar.append(moduleSelectorRow, controlsRow);

        this.logContainer.style.flex = '1';
        this.logContainer.style.overflowY = 'auto';
        this.logContainer.style.overflowX = 'hidden';
        this.logContainer.style.paddingRight = '4px';
        // Reserve space at bottom so floating buttons do not obscure last lines
        this.logContainer.style.paddingBottom = '48px';
        this.logContainer.style.border = '1px solid rgba(255,255,255,0.08)';
        this.logContainer.style.background = 'rgba(12, 14, 18, 0.1)';
        this.logContainer.style.borderRadius = '0';
        this.logContainer.style.fontSize = '11px';
        this.logContainer.style.lineHeight = '1.4';
        this.logContainer.style.wordBreak = 'break-word';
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
        entryElement.style.padding = '4px 6px';
        entryElement.style.whiteSpace = 'pre-wrap';
        entryElement.style.fontSize = '11px';
        entryElement.style.lineHeight = '1.45';
        entryElement.style.borderBottom = '1px solid rgba(255,255,255,0.04)';
        entryElement.style.color = '#d8dee9';

        const timestampNode = document.createElement('span');
        timestampNode.className = 'log-timestamp';
        timestampNode.style.color = '#94a3b8';
        timestampNode.textContent = `[${timestamp}] `;

        const moduleNode = document.createElement('span');
        moduleNode.textContent = module ? `[${module}] ` : '';
        moduleNode.style.color = '#cbd5e1';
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
            detailNode.style.color = '#b0bec5';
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
        wrapper.style.position = 'absolute';
        wrapper.style.right = '8px';
        wrapper.style.bottom = '8px';
        wrapper.style.display = 'flex';
        wrapper.style.flexDirection = 'column';
        wrapper.style.gap = '8px';
        wrapper.style.zIndex = '20';

        const makeBtn = (label: string, title: string): HTMLButtonElement => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.title = title;
            btn.textContent = label;
            btn.style.width = '40px';
            btn.style.height = '28px';
            btn.style.display = 'flex';
            btn.style.alignItems = 'center';
            btn.style.justifyContent = 'center';
            btn.style.background = 'rgba(14,17,22,0.75)';
            btn.style.color = '#e5e9f0';
            btn.style.border = '1px solid rgba(255,255,255,0.06)';
            btn.style.cursor = 'pointer';
            btn.style.borderRadius = '0';
            btn.style.fontSize = '12px';
            btn.style.padding = '0';
            btn.style.opacity = '0.92';
            btn.style.boxSizing = 'border-box';
            btn.addEventListener('mouseenter', () => { btn.style.background = 'rgba(20,24,28,0.9)'; });
            btn.addEventListener('mouseleave', () => { btn.style.background = 'rgba(14,17,22,0.75)'; });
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

        button.style.display = 'flex';
        button.style.alignItems = 'center';
        button.style.gap = '6px';

        button.style.minWidth = '70px';
        button.style.padding = '4px 8px';
        button.style.background = this.levelFilterState[level]
            ? 'rgba(125, 211, 252, 0.15)'
            : 'rgba(255,255,255,0.04)';

        button.style.color = this.levelFilterState[level]
            ? '#bde2ff'
            : '#cbd5e1';

        button.style.border = '1px solid rgba(255,255,255,0.08)';
        button.style.cursor = 'pointer';
        button.style.borderRadius = '0';
        button.style.fontSize = '10px';
        button.style.letterSpacing = '0.5px';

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
                ? 'rgba(125, 211, 252, 0.15)'
                : 'rgba(255,255,255,0.04)';

            button.style.color = this.levelFilterState[level]
                ? '#bde2ff'
                : '#cbd5e1';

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
