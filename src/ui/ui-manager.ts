import { LogPanel } from './log-panel';
import { SettingsPanel } from './settings-panel';
import { MinimizedButtonManager } from './minimized-button-manager';
import type { FloatingPanel } from './floating-panel';
import { LogLevel } from '../shared/log-types';
import { isRuntimeEnabled, loadConfig, subscribeConfig } from '../config/store';

export class UIManager {
    private readonly buttonManager = new MinimizedButtonManager();
    private readonly logPanel: LogPanel;
    private readonly settingsPanel: SettingsPanel;
    private readonly panels: FloatingPanel[];
    private zIndexCounter = 1200;
    private initialized = false;
    private unlistenConfig?: () => void;

    public constructor() {
        this.logPanel = new LogPanel(this);
        this.settingsPanel = new SettingsPanel(this.logPanel, this);
        this.panels = [this.logPanel, this.settingsPanel];
        this.unlistenConfig = subscribeConfig(() => {
            if (!isRuntimeEnabled()) {
                this.logPanel.hideAll();
            } else {
                this.logPanel.showByState();
            }
        });
    }

    public install(): void {
        if (this.initialized) {
            return;
        }
        this.initialized = true;
        if (document.readyState === 'loading') {
            window.addEventListener('DOMContentLoaded', () => this.initialize());
        } else {
            this.initialize();
        }
    }

    public destroy(): void {
        if (!this.initialized) {
            return;
        }
        this.initialized = false;
        this.unlistenConfig?.();
        this.unlistenConfig = undefined;
        this.panels.forEach((panel) => panel.unmount());
    }

    public raisePanel(panel: FloatingPanel): void {
        this.zIndexCounter += 1;
        panel.setZIndex(this.zIndexCounter);
    }

    public createMinimizedButton(
        panelId: string,
        label: string,
        restore: () => void,
        top: number,
        left: number,
    ): HTMLButtonElement {
        return this.buttonManager.createButton(panelId, label, restore, top, left);
    }

    public removeMinimizedButton(panelId: string): void {
        this.buttonManager.removeButton(panelId);
    }

    public appendLog(level: LogLevel, module: string | null, message: string, args: unknown[]): void {
        this.logPanel.appendLog(level, (module as any), message, args);
    }

    private initialize(): void {
        this.panels.forEach((panel) => panel.mount());
        this.logPanel.minimize();
        this.settingsPanel.minimize();
        const cfg = loadConfig();
        void cfg;
        if (!isRuntimeEnabled()) {
            this.logPanel.hideAll();
        } else {
            this.logPanel.showByState();
        }
    }
}
let uiManagerRef: UIManager | null = null;

export function getUIManager(): UIManager {
    if (!uiManagerRef) {
        uiManagerRef = new UIManager();
    }
    return uiManagerRef;
}

export function resetUIManager(): void {
    uiManagerRef?.destroy();
    uiManagerRef = null;
}

export const inspector = {
    append: (level: LogLevel, module: string | null, message: string, args: unknown[]) => {
        getUIManager().appendLog(level, module, message, args);
    },
};
