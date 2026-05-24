import { applyStyles, uiTheme } from './styles';
import {
  getMinimizedButtonUiState,
  normalizeMinimizedButtonUiState,
  saveMinimizedButtonUiState,
} from './ui-state-store';

type EdgeSide = 'left' | 'right';

interface MinimizedButtonState {
  readonly panelId: string;
  readonly element: HTMLButtonElement;
  side: EdgeSide;
  top: number;
  readonly restore: () => void;
  clickSuppressed: boolean;
}

interface DragState {
  readonly panelId: string;
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly startTop: number;
  readonly startLeft: number;
  moved: boolean;
}

const BUTTON_WIDTH = 32;
const BUTTON_HEIGHT = 28;
const EDGE_GAP = 6;

export class MinimizedButtonManager {
  private readonly buttons = new Map<string, MinimizedButtonState>();
  private dragState: DragState | null = null;

  public constructor() {
    window.addEventListener('resize', () => this.layout());
  }

  public createButton(
    panelId: string,
    label: string,
    restore: () => void,
    initialTop: number,
    initialLeft: number,
  ): HTMLButtonElement {
    const restored = getMinimizedButtonUiState(panelId);
    const fallbackSide: EdgeSide = initialLeft < window.innerWidth / 2 ? 'left' : 'right';
    const fallbackTop = this.clampTop(initialTop);
    const safeState = restored
      ? normalizeMinimizedButtonUiState(restored)
      : { side: fallbackSide, top: fallbackTop };
    const side = safeState.side;
    const top = safeState.top;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    applyStyles(button, {
      position: 'fixed',
      minWidth: `${BUTTON_WIDTH}px`,
      height: `${BUTTON_HEIGHT}px`,
      padding: '0 8px',
      background: uiTheme.surfaceRaised,
      color: uiTheme.text,
      border: `1px solid ${uiTheme.border}`,
      boxShadow: '0 12px 30px rgba(0,0,0,0.28)',
      cursor: 'grab',
      fontSize: '11px',
      letterSpacing: '0',
      textAlign: 'center',
      zIndex: '1000',
      userSelect: 'none',
      outline: 'none',
      boxSizing: 'border-box',
      borderRadius: '0',
      top: `${top}px`,
    });
    button.style[side] = `${EDGE_GAP}px`;

    const state: MinimizedButtonState = {
      panelId,
      element: button,
      side,
      top,
      restore,
      clickSuppressed: false,
    };

    button.addEventListener('pointerdown', (event) => this.handlePointerDown(event, state));
    button.addEventListener('click', (event) => this.handleClick(event, state));

    document.body.appendChild(button);
    this.buttons.set(panelId, state);
    this.layout();
    return button;
  }

  public removeButton(panelId: string): void {
    const state = this.buttons.get(panelId);
    if (!state) {
      return;
    }

    state.element.remove();
    this.buttons.delete(panelId);
    this.layout();
  }

  private handlePointerDown(event: PointerEvent, state: MinimizedButtonState): void {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    this.dragState = {
      panelId: state.panelId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTop: state.top,
      startLeft: state.side === 'left' ? EDGE_GAP : window.innerWidth - EDGE_GAP - BUTTON_WIDTH,
      moved: false,
    };

    state.clickSuppressed = false;
    state.element.setPointerCapture(event.pointerId);
    state.element.style.cursor = 'grabbing';
    document.addEventListener('pointermove', this.handlePointerMove);
    document.addEventListener('pointerup', this.handlePointerUp, { once: true });
  }

  private handlePointerMove = (event: PointerEvent): void => {
    if (!this.dragState || event.pointerId !== this.dragState.pointerId) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const deltaX = event.clientX - this.dragState.startX;
    const deltaY = event.clientY - this.dragState.startY;
    const state = this.buttons.get(this.dragState.panelId);
    if (!state) {
      return;
    }

    this.dragState.moved = this.dragState.moved || Math.abs(deltaX) > 3 || Math.abs(deltaY) > 3;
    state.clickSuppressed = this.dragState.moved;

    const left = this.clampLeft(this.dragState.startLeft + deltaX);
    const top = this.clampTop(this.dragState.startTop + deltaY);
    state.top = top;
    state.element.style.left = `${left}px`;
    state.element.style.top = `${top}px`;
    state.element.style.right = '';
  };

  private handlePointerUp = (event: PointerEvent): void => {
    if (!this.dragState || event.pointerId !== this.dragState.pointerId) {
      return;
    }

    const state = this.buttons.get(this.dragState.panelId);
    if (!state) {
      this.cleanDrag();
      return;
    }

    const deltaX = event.clientX - this.dragState.startX;
    const finalLeft = this.clampLeft(this.dragState.startLeft + deltaX);
    state.side = finalLeft + BUTTON_WIDTH / 2 < window.innerWidth / 2 ? 'left' : 'right';
    state.element.style.left = '';
    state.element.style.right = '';
    state.element.style[state.side] = `${EDGE_GAP}px`;
    state.element.style.top = `${state.top}px`;
    state.element.style.cursor = 'grab';
    this.persistButtonState(state);
    this.layout();
    this.cleanDrag();
  };

  private handleClick(event: MouseEvent, state: MinimizedButtonState): void {
    if (state.clickSuppressed) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    state.restore();
  }

  private layout(): void {
    const leftButtons = Array.from(this.buttons.values()).filter((item) => item.side === 'left');
    const rightButtons = Array.from(this.buttons.values()).filter((item) => item.side === 'right');
    this.stackEdge(leftButtons);
    this.stackEdge(rightButtons);
  }

  private stackEdge(buttons: MinimizedButtonState[]): void {
    buttons.sort((a, b) => a.top - b.top);
    let currentTop = EDGE_GAP;

    for (const state of buttons) {
      const maxTop = window.innerHeight - BUTTON_HEIGHT - EDGE_GAP;
      const assignedTop = Math.min(Math.max(currentTop, EDGE_GAP), maxTop);
      state.top = assignedTop;
      state.element.style.top = `${assignedTop}px`;
      currentTop = assignedTop + BUTTON_HEIGHT + EDGE_GAP;
      this.persistButtonState(state);
    }
  }

  private clampTop(value: number): number {
    return Math.min(Math.max(value, EDGE_GAP), window.innerHeight - BUTTON_HEIGHT - EDGE_GAP);
  }

  private clampLeft(value: number): number {
    return Math.min(Math.max(value, EDGE_GAP), window.innerWidth - BUTTON_WIDTH - EDGE_GAP);
  }

  private cleanDrag(): void {
    if (!this.dragState) {
      return;
    }

    document.removeEventListener('pointermove', this.handlePointerMove);
    this.dragState = null;
  }

  private persistButtonState(state: MinimizedButtonState): void {
    saveMinimizedButtonUiState(state.panelId, {
      side: state.side,
      top: state.top,
    });
  }
}
