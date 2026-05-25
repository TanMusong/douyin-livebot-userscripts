import { applyStyles, styleActionButton, uiTheme } from './styles';

interface AlertOptions {
  title?: string;
  confirmText?: string;
}

interface ConfirmOptions extends AlertOptions {
  cancelText?: string;
}

export class PromptOverlay {
  private static singleton: PromptOverlay | null = null;
  private readonly queue: Array<() => void> = [];
  private active = false;

  public static shared(): PromptOverlay {
    if (!PromptOverlay.singleton) {
      PromptOverlay.singleton = new PromptOverlay();
    }
    return PromptOverlay.singleton;
  }

  public alert(message: string, options: AlertOptions = {}): Promise<void> {
    return new Promise((resolve) => {
      this.enqueue(() => {
        this.openDialog({
          title: options.title ?? '提示',
          message,
          confirmText: options.confirmText ?? '我知道了',
          onConfirm: () => resolve(),
          onCancel: () => resolve(),
          showCancel: false,
        });
      });
    });
  }

  public confirm(message: string, options: ConfirmOptions = {}): Promise<boolean> {
    return new Promise((resolve) => {
      this.enqueue(() => {
        this.openDialog({
          title: options.title ?? '确认操作',
          message,
          confirmText: options.confirmText ?? '确认',
          cancelText: options.cancelText ?? '取消',
          onConfirm: () => resolve(true),
          onCancel: () => resolve(false),
          showCancel: true,
        });
      });
    });
  }

  private enqueue(task: () => void): void {
    this.queue.push(task);
    this.flushQueue();
  }

  private flushQueue(): void {
    if (this.active) {
      return;
    }
    const next = this.queue.shift();
    if (!next) {
      return;
    }
    this.active = true;
    next();
  }

  private openDialog(params: {
    title: string;
    message: string;
    confirmText: string;
    cancelText?: string;
    showCancel: boolean;
    onConfirm: () => void;
    onCancel: () => void;
  }): void {
    const mask = document.createElement('div');
    applyStyles(mask, {
      position: 'fixed',
      inset: '0',
      background: 'rgba(2, 6, 18, 0.56)',
      backdropFilter: 'blur(4px)',
      zIndex: '2147483646',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '12px',
    });

    const panel = document.createElement('div');
    applyStyles(panel, {
      width: 'min(420px, calc(100vw - 24px))',
      background: uiTheme.surfaceRaised,
      border: `1px solid ${uiTheme.border}`,
      borderRadius: '14px',
      boxShadow: '0 24px 56px rgba(2, 6, 20, 0.56), 0 0 0 1px rgba(164, 186, 255, 0.15) inset',
      padding: '14px',
      boxSizing: 'border-box',
      color: uiTheme.text,
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    });

    const title = document.createElement('div');
    title.textContent = params.title;
    applyStyles(title, {
      fontSize: '13px',
      fontWeight: '700',
      color: uiTheme.text,
    });

    const message = document.createElement('div');
    message.textContent = params.message;
    applyStyles(message, {
      fontSize: '12px',
      lineHeight: '1.7',
      color: uiTheme.textMuted,
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
    });

    const actions = document.createElement('div');
    applyStyles(actions, {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: '8px',
    });

    const finish = (callback: () => void): void => {
      callback();
      mask.remove();
      this.active = false;
      this.flushQueue();
    };

    if (params.showCancel) {
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.textContent = params.cancelText ?? '取消';
      styleActionButton(cancel);
      cancel.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        finish(params.onCancel);
      });
      actions.appendChild(cancel);
    }

    const confirm = document.createElement('button');
    confirm.type = 'button';
    confirm.textContent = params.confirmText;
    styleActionButton(confirm, 'accent');
    confirm.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      finish(params.onConfirm);
    });
    actions.appendChild(confirm);

    panel.append(title, message, actions);
    mask.appendChild(panel);

    const handleKeydown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      document.removeEventListener('keydown', handleKeydown, true);
      finish(params.onCancel);
    };

    document.addEventListener('keydown', handleKeydown, true);
    mask.addEventListener('click', (event) => {
      if (event.target !== mask) {
        return;
      }
      document.removeEventListener('keydown', handleKeydown, true);
      finish(params.onCancel);
    });

    panel.addEventListener('click', (event) => {
      event.stopPropagation();
    });

    document.body.appendChild(mask);
    confirm.focus();
  }
}
