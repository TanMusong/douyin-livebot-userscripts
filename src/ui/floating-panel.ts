import type { UIManager } from './ui-manager';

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
  }

  public setZIndex(value: number): void {
    this.state.zIndex = value;
    this.root.style.zIndex = `${value}`;
  }

  public getPanelState(): PanelState {
    return { ...this.state };
  }

  public minimize(): void {
    if (this.state.minimized) {
      return;
    }

    this.state.minimized = true;
    this.root.style.display = 'none';
    this.minimizedButton = this.manager.createMinimizedButton(
      this.id,
      this.title,
      () => this.restore(),
      this.state.top,
      this.state.left,
    );
  }

  public restore(): void {
    if (!this.state.minimized) {
      return;
    }

    this.state.minimized = false;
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

  protected buildPanel(): void {
    this.root.className = 'livebot-panel-root';
    this.root.style.position = 'fixed';
    this.root.style.display = 'flex';
    this.root.style.flexDirection = 'column';
    this.root.style.minWidth = '240px';
    this.root.style.minHeight = '140px';
    this.root.style.width = `${this.state.width}px`;
    this.root.style.height = `${this.state.height}px`;
    this.root.style.left = `${this.state.left}px`;
    this.root.style.top = `${this.state.top}px`;
    this.root.style.background = 'rgba(8, 10, 14, 0.94)';
    this.root.style.color = '#e5e9f0';
    this.root.style.border = '1px solid rgba(255,255,255,0.08)';
    this.root.style.boxShadow = '0 10px 30px rgba(0,0,0,0.24)';
    this.root.style.fontSize = '12px';
    this.root.style.letterSpacing = '0.01em';
    this.root.style.userSelect = 'none';
    this.root.style.padding = '0';
    this.root.style.boxSizing = 'border-box';
    this.root.style.rowGap = '0';
    this.root.style.outline = 'none';
    this.root.style.zIndex = `${this.state.zIndex}`;
    this.root.style.borderRadius = '0';

    this.header.className = 'livebot-panel-header';
    this.header.style.display = 'flex';
    this.header.style.alignItems = 'center';
    this.header.style.justifyContent = 'space-between';
    this.header.style.height = '34px';
    this.header.style.padding = '0 10px';
    this.header.style.background = 'rgba(18, 22, 28, 0.98)';
    this.header.style.cursor = 'grab';
    this.header.style.borderBottom = '1px solid rgba(255,255,255,0.08)';
    this.header.style.flexShrink = '0';
    this.header.style.boxSizing = 'border-box';

    this.titleLabel.textContent = this.title;
    this.titleLabel.style.fontSize = '11px';
    this.titleLabel.style.fontWeight = '700';
    this.titleLabel.style.textTransform = 'uppercase';
    this.titleLabel.style.letterSpacing = '0.1em';

    this.buttonGroup.style.display = 'flex';
    this.buttonGroup.style.alignItems = 'center';
    this.buttonGroup.style.gap = '6px';

    const minimizeControl = document.createElement('button');
    minimizeControl.type = 'button';
    minimizeControl.textContent = '–';
    minimizeControl.style.width = '28px';
    minimizeControl.style.height = '24px';
    minimizeControl.style.border = '1px solid rgba(255,255,255,0.1)';
    minimizeControl.style.background = 'rgba(14, 17, 22, 0.9)';
    minimizeControl.style.color = '#cbd5e1';
    minimizeControl.style.cursor = 'pointer';
    minimizeControl.style.padding = '0';
    minimizeControl.style.fontSize = '12px';
    minimizeControl.style.textAlign = 'center';
    minimizeControl.style.borderRadius = '0';
    minimizeControl.addEventListener('click', (event) => {
      event.stopPropagation();
      this.minimize();
    });

    this.buttonGroup.append(minimizeControl);
    this.header.append(this.titleLabel, this.buttonGroup);

    this.content.className = 'livebot-panel-content';
    this.content.style.flex = '1';
    this.content.style.overflow = 'hidden';
    this.content.style.display = 'flex';
    this.content.style.flexDirection = 'column';
    this.content.style.padding = '10px';
    this.content.style.boxSizing = 'border-box';

    this.resizer.className = 'livebot-panel-resizer';
    this.resizer.style.position = 'absolute';
    this.resizer.style.width = '14px';
    this.resizer.style.height = '14px';
    this.resizer.style.right = '0';
    this.resizer.style.bottom = '0';
    this.resizer.style.cursor = 'se-resize';
    this.resizer.style.background = 'transparent';

    const body = this.renderBody();
    body.style.flex = '1';
    this.content.appendChild(body);

    this.root.append(this.header, this.content, this.resizer);
    this.root.addEventListener('pointerdown', () => this.manager.raisePanel(this));
    this.header.addEventListener('pointerdown', this.handleDragStart);
    this.resizer.addEventListener('pointerdown', this.handleResizeStart);
  }

  protected updateLayout(): void {
    this.root.style.left = `${Math.max(6, Math.min(this.state.left, window.innerWidth - this.state.width - 6))}px`;
    this.root.style.top = `${Math.max(6, Math.min(this.state.top, window.innerHeight - this.state.height - 6))}px`;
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
    this.state.width = Math.max(260, Math.min(nextWidth, window.innerWidth - this.state.left - 6));
    this.state.height = Math.max(160, Math.min(nextHeight, window.innerHeight - this.state.top - 6));
    this.updateLayout();
  };

  private handleResizeEnd = (): void => {
    this.resizeState = null;
  };
}
