import { LogPanel } from './log-panel';
import { SettingsPanel } from './settings-panel';
import { MinimizedButtonManager } from './minimized-button-manager';
import type { FloatingPanel } from './floating-panel';
import { LogLevel } from '../shared/log-types';
import { loadConfig, subscribeConfig } from '../config/store';

export class UIManager {
    private readonly buttonManager = new MinimizedButtonManager();
    private readonly logPanel: LogPanel;
    private readonly settingsPanel: SettingsPanel;
    private readonly panels: FloatingPanel[];
    private zIndexCounter = 1200;

    public constructor() {
        this.logPanel = new LogPanel(this);
        this.settingsPanel = new SettingsPanel(this.logPanel, this);
        this.panels = [this.logPanel, this.settingsPanel];
        subscribeConfig((cfg) => {
            if (!cfg.enabled) {
                this.settingsPanel.minimize();
                this.logPanel.hideAll();
            } else {
                this.logPanel.showByState();
            }
        });
    }

    public install(): void {
        if (document.readyState === 'loading') {
            window.addEventListener('DOMContentLoaded', () => this.initialize());
        } else {
            this.initialize();
        }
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
        if (!cfg.enabled) {
            this.logPanel.hideAll();
        } else {
            this.logPanel.showByState();
        }
    }
}

export const uiManager = new UIManager();
export const inspector = {
    append: (level: LogLevel, module: string | null, message: string, args: unknown[]) => {
        uiManager.appendLog(level, module, message, args);
    },
};
