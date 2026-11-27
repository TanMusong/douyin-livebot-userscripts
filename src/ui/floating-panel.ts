import type { UIManager } from './ui-manager';
import { applyStyles, styleActionButton, uiTheme } from './styles';
import { getPanelUiState, normalizePanelUiState, savePanelUiState } from './ui-state-store';

/** 底部 tip 框相对弹窗的位置尺寸 */
const TIP_BAR_HEIGHT = 28;
const TIP_BAR_GAP = 6;
const TIP_BAR_SPACE = TIP_BAR_HEIGHT + TIP_BAR_GAP;

export interface PanelState {
  left: number;
  top: number;
  width: number;
  height: number;
  minimized: boolean;
  zIndex: number;
}

export abstract class FloatingPanel {
  protected readonly root = document.createElement('section');
  protected readonly header = document.createElement('div');
  protected readonly titleLabel = document.createElement('span');
  protected readonly buttonGroup = document.createElement('div');
  protected readonly content = document.createElement('div');
  protected readonly resizer = document.createElement('div');
  private readonly tipBar = document.createElement('div');
  protected minimizedButton?: HTMLButtonElement;
  protected state: PanelState;

  private dragState:
    | {
        startX: number;
        startY: number;
        startLeft: number;
        startTop: number;
      }
    | null = null;
  private resizeState:
    | {
        startX: number;
        startY: number;
        startWidth: number;
        startHeight: number;
      }
    | null = null;
  private built = false;

  public constructor(
    protected readonly id: string,
    protected readonly manager: UIManager,
    initialState: PanelState,
  ) {
    const restored = getPanelUiState(this.id);
    if (restored) {
      const normalized = normalizePanelUiState(restored);
      this.state = {
        ...initialState,
        ...normalized,
        minimized: restored.minimized,
      };
      return;
    }
    this.state = { ...initialState };
  }

  public mount(): void {
    if (!this.built) {
      this.buildPanel();
      this.built = true;
    }

    document.body.appendChild(this.root);
    this.updateLayout();
    this.manager.raisePanel(this);
    if (this.state.minimized) {
      this.root.style.display = 'none';
      this.minimizedButton = this.manager.createMinimizedButton(
        this.id,
        this.title,
        () => this.restore(),
        this.state.top,
        this.state.left,
      );
    }
  }

  public unmount(): void {
    if (this.minimizedButton) {
      this.manager.removeMinimizedButton(this.id);
      this.minimizedButton = undefined;
    }
    this.root.remove();
  }

  public setZIndex(value: number): void {
    this.state.zIndex = value;
    this.root.style.zIndex = `${value}`;
  }

  public getPanelState(): PanelState {
    return { ...this.state };
  }

  public minimize(): void {
    void this.minimizeInternal();
  }

  public restore(): void {
    if (!this.state.minimized) {
      return;
    }

    this.state.minimized = false;
    this.persistState();
    this.root.style.display = 'flex';
    if (this.minimizedButton) {
      this.manager.removeMinimizedButton(this.id);
      this.minimizedButton = undefined;
    }
    this.updateLayout();
    this.manager.raisePanel(this);
  }

  protected abstract get title(): string;
  protected abstract renderBody(): HTMLElement;
  protected beforeMinimize(): boolean | Promise<boolean> {
    return true;
  }

  protected buildPanel(): void {
    this.root.className = 'livebot-panel-root';
    applyStyles(this.root, {
      position: 'fixed',
      display: 'flex',
      flexDirection: 'column',
      minWidth: '800px',
      minHeight: '500px',
      width: `${this.state.width}px`,
      height: `${this.state.height}px`,
      left: `${this.state.left}px`,
      top: `${this.state.top}px`,
      background: uiTheme.surface,
      color: uiTheme.text,
      border: `1px solid ${uiTheme.border}`,
      boxShadow: '0 24px 56px rgba(2, 6, 20, 0.56), 0 0 0 1px rgba(164, 186, 255, 0.18) inset',
      fontSize: '12px',
      letterSpacing: '0',
      userSelect: 'none',
      padding: '0',
      boxSizing: 'border-box',
      rowGap: '0',
      outline: 'none',
      zIndex: `${this.state.zIndex}`,
      borderRadius: '14px',
      overflow: 'visible',
      backdropFilter: 'blur(14px) saturate(125%)',
    });

    this.header.className = 'livebot-panel-header';
    applyStyles(this.header, {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: '38px',
      padding: '0 10px 0 12px',
      background: uiTheme.surfaceRaised,
      cursor: 'grab',
      borderBottom: `1px solid ${uiTheme.border}`,
      boxShadow: 'inset 0 -1px 0 rgba(164,186,255,0.2)',
      flexShrink: '0',
      boxSizing: 'border-box',
      borderRadius: '14px 14px 0 0',
    });

    this.titleLabel.textContent = this.title;
    applyStyles(this.titleLabel, {
      fontSize: '12px',
      fontWeight: '700',
      color: uiTheme.text,
      letterSpacing: '0.2px',
    });

    applyStyles(this.buttonGroup, {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
    });

    const minimizeControl = document.createElement('button');
    minimizeControl.type = 'button';
    minimizeControl.textContent = '×';
    minimizeControl.title = '关闭';
    styleActionButton(minimizeControl);
    minimizeControl.style.width = '30px';
    minimizeControl.style.padding = '0';
    minimizeControl.style.fontSize = '18px';
    minimizeControl.style.lineHeight = '28px';
    minimizeControl.addEventListener('click', (event) => {
      event.stopPropagation();
      this.minimize();
    });

    this.buttonGroup.append(minimizeControl);
    this.header.append(this.titleLabel, this.buttonGroup);

    this.content.className = 'livebot-panel-content';
    applyStyles(this.content, {
      flex: '1',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      padding: '12px',
      boxSizing: 'border-box',
      background: 'rgba(255,255,255,0.015)',
      borderRadius: '0 0 14px 14px',
    });

    this.resizer.className = 'livebot-panel-resizer';
    applyStyles(this.resizer, {
      position: 'absolute',
      width: '18px',
      height: '18px',
      right: '0',
      bottom: '0',
      cursor: 'se-resize',
      background: `linear-gradient(135deg, transparent 50%, ${uiTheme.border} 50%)`,
      opacity: '0.65',
      borderRadius: '0 0 14px 0',
    });

    const body = this.renderBody();
    body.style.flex = '1';
    this.content.appendChild(body);

    this.buildTipBar();
    this.root.append(this.header, this.content, this.resizer, this.tipBar);
    this.root.addEventListener('pointerdown', () => this.manager.raisePanel(this));
    this.header.addEventListener('pointerdown', this.handleDragStart);
    this.resizer.addEventListener('pointerdown', this.handleResizeStart);
  }

  private buildTipBar(): void {
    this.tipBar.className = 'livebot-panel-tip';
    applyStyles(this.tipBar, {
      position: 'absolute',
      top: `calc(100% + ${TIP_BAR_GAP}px)`,
      left: '0',
      right: '0',
      height: `${TIP_BAR_HEIGHT}px`,
      boxSizing: 'border-box',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '4px',
      background: uiTheme.surface,
      border: `1px solid ${uiTheme.border}`,
      borderRadius: '12px',
      boxShadow: '0 24px 56px rgba(2, 6, 20, 0.56), 0 0 0 1px rgba(164, 186, 255, 0.18) inset',
      backdropFilter: 'blur(14px) saturate(125%)',
      fontSize: '12px',
      color: uiTheme.textMuted,
      whiteSpace: 'nowrap',
    });

    const tipText = document.createElement('span');
    tipText.textContent = '7*24桌面端LiveBuddy已发布测试版，';

    const tipLink = document.createElement('a');
    tipLink.textContent = '抢先体验';
    tipLink.href = 'https://afdian.com/a/tanmusong';
    tipLink.target = '_blank';
    tipLink.rel = 'noreferrer';
    applyStyles(tipLink, {
      color: uiTheme.accent,
      cursor: 'pointer',
      textDecoration: 'none',
      fontWeight: '600',
    });

    this.tipBar.append(tipText, tipLink);
  }

  protected updateLayout(): void {
    this.state = normalizePanelUiState(this.state);
    const maxTop = Math.max(6, window.innerHeight - this.state.height - TIP_BAR_SPACE);
    if (this.state.top > maxTop) {
      this.state.top = maxTop;
    }
    this.root.style.left = `${this.state.left}px`;
    this.root.style.top = `${this.state.top}px`;
    this.root.style.width = `${this.state.width}px`;
    this.root.style.height = `${this.state.height}px`;
  }

  private handleDragStart = (event: PointerEvent): void => {
    if (event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement;
    if (target.closest('button')) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    this.dragState = {
      startX: event.clientX,
      startY: event.clientY,
      startLeft: this.state.left,
      startTop: this.state.top,
    };

    document.addEventListener('pointermove', this.handleDragMove);
    document.addEventListener('pointerup', this.handleDragEnd, { once: true });
    this.header.style.cursor = 'grabbing';
  };

  private handleDragMove = (event: PointerEvent): void => {
    if (!this.dragState) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const nextLeft = this.dragState.startLeft + event.clientX - this.dragState.startX;
    const nextTop = this.dragState.startTop + event.clientY - this.dragState.startY;
    this.state.left = Math.min(Math.max(nextLeft, 6), window.innerWidth - this.state.width - 6);
    this.state.top = Math.min(Math.max(nextTop, 6), window.innerHeight - this.state.height - 6);
    this.updateLayout();
  };

  private handleDragEnd = (): void => {
    this.dragState = null;
    this.header.style.cursor = 'grab';
    this.persistState();
  };

  private handleResizeStart = (event: PointerEvent): void => {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    this.resizeState = {
      startX: event.clientX,
      startY: event.clientY,
      startWidth: this.state.width,
      startHeight: this.state.height,
    };

    document.addEventListener('pointermove', this.handleResizeMove);
    document.addEventListener('pointerup', this.handleResizeEnd, { once: true });
  };

  private handleResizeMove = (event: PointerEvent): void => {
    if (!this.resizeState) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const nextWidth = this.resizeState.startWidth + event.clientX - this.resizeState.startX;
    const nextHeight = this.resizeState.startHeight + event.clientY - this.resizeState.startY;
    this.state.width = Math.max(800, Math.min(nextWidth, window.innerWidth - this.state.left - 6));
    this.state.height = Math.max(500, Math.min(nextHeight, window.innerHeight - this.state.top - 6 - TIP_BAR_SPACE));
    this.updateLayout();
  };

  private handleResizeEnd = (): void => {
    this.resizeState = null;
    this.persistState();
  };

  private persistState(): void {
    savePanelUiState(this.id, {
      left: this.state.left,
      top: this.state.top,
      width: this.state.width,
      height: this.state.height,
      minimized: this.state.minimized,
    });
  }

  private async minimizeInternal(): Promise<void> {
    if (this.state.minimized) {
      return;
    }
    const allow = await this.beforeMinimize();
    if (!allow) {
      return;
    }

    this.state.minimized = true;
    this.persistState();
    this.root.style.display = 'none';
    this.minimizedButton = this.manager.createMinimizedButton(
      this.id,
      this.title,
      () => this.restore(),
      this.state.top,
      this.state.left,
    );
  }
}
