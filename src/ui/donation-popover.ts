import { applyStyles, styleActionButton, uiTheme } from './styles';

interface DonationPopoverState {
  overlay: HTMLDivElement;
  card: HTMLDivElement;
  cleanup: () => void;
}

export class DonationPopover {
  private state: DonationPopoverState | null = null;

  public open(anchor: HTMLElement): void {
    this.close();

    const overlay = document.createElement('div');
    applyStyles(overlay, {
      position: 'fixed',
      inset: '0',
      zIndex: '2200',
      background: 'transparent',
      pointerEvents: 'auto',
    });

    const card = document.createElement('div');
    applyStyles(card, {
      position: 'fixed',
      width: '268px',
      background: 'rgba(8, 14, 22, 0.9)',
      border: `1px solid ${uiTheme.border}`,
      boxShadow: '0 24px 52px rgba(0,0,0,0.45), 0 0 0 1px rgba(57,227,255,0.22) inset',
      padding: '10px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      overflow: 'hidden',
      backdropFilter: 'blur(12px)',
    });

    const rect = anchor.getBoundingClientRect();
    card.style.left = `${Math.max(8, rect.left)}px`;
    card.style.top = `${Math.max(8, rect.top - 294)}px`;

    const title = document.createElement('div');
    title.textContent = '感谢投喂';
    applyStyles(title, {
      color: uiTheme.text,
      fontSize: '12px',
      fontWeight: '700',
      letterSpacing: '0.4px',
    });

    const box = document.createElement('div');
    box.textContent = '礼物盒';
    applyStyles(box, {
      height: '34px',
      border: `1px solid ${uiTheme.borderMuted}`,
      background: 'linear-gradient(180deg, rgba(57,227,255,0.22), rgba(57,227,255,0.06))',
      color: uiTheme.text,
      fontSize: '11px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transformOrigin: 'center bottom',
      animation: 'livebotGiftBoxOpen 420ms ease-out',
    });

    const qrRow = document.createElement('div');
    applyStyles(qrRow, {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '8px',
    });

    qrRow.append(this.createFakeQr('微信赞赏'), this.createFakeQr('支付宝赞赏'));

    const hint = document.createElement('div');
    hint.textContent = '点击任意位置关闭';
    applyStyles(hint, {
      color: uiTheme.textDim,
      fontSize: '10px',
      textAlign: 'center',
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '关闭';
    styleActionButton(closeBtn, 'accent');
    closeBtn.style.alignSelf = 'center';
    closeBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    });

    this.appendParticles(card);
    card.append(title, box, qrRow, hint, closeBtn);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    const onOverlayPointerDown = (event: PointerEvent): void => {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    };

    const stopPropagation = (event: Event): void => {
      event.stopPropagation();
    };

    overlay.addEventListener('pointerdown', onOverlayPointerDown);
    card.addEventListener('pointerdown', stopPropagation);
    card.addEventListener('click', stopPropagation);

    const cleanup = (): void => {
      overlay.removeEventListener('pointerdown', onOverlayPointerDown);
      card.removeEventListener('pointerdown', stopPropagation);
      card.removeEventListener('click', stopPropagation);
      overlay.remove();
    };

    this.state = { overlay, card, cleanup };
  }

  public close(): void {
    if (!this.state) {
      return;
    }
    this.state.cleanup();
    this.state = null;
  }

  private createFakeQr(label: string): HTMLElement {
    const wrap = document.createElement('div');
    applyStyles(wrap, {
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      alignItems: 'center',
      border: `1px solid ${uiTheme.borderMuted}`,
      padding: '6px',
      background: 'rgba(5, 18, 28, 0.6)',
    });

    const qr = document.createElement('div');
    qr.textContent = '假二维码';
    applyStyles(qr, {
      width: '92px',
      height: '92px',
      background:
        'repeating-linear-gradient(45deg, rgba(57,227,255,0.75) 0 6px, rgba(8,14,22,0.8) 6px 12px)',
      color: '#03202a',
      fontSize: '11px',
      fontWeight: '700',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      textShadow: '0 1px 0 rgba(255,255,255,0.3)',
    });

    const caption = document.createElement('span');
    caption.textContent = label;
    applyStyles(caption, {
      color: uiTheme.textMuted,
      fontSize: '10px',
    });

    wrap.append(qr, caption);
    return wrap;
  }

  private appendParticles(host: HTMLElement): void {
    const styleId = 'livebot-donation-popover-style';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
@keyframes livebotGiftBoxOpen {
  0% { transform: scaleY(0.2) translateY(8px); opacity: 0.2; }
  70% { transform: scaleY(1.06) translateY(-2px); opacity: 1; }
  100% { transform: scaleY(1) translateY(0); opacity: 1; }
}
@keyframes livebotFloatParticle {
  0% { transform: translateY(0) scale(0.6); opacity: 0; }
  20% { opacity: 1; }
  100% { transform: translateY(-58px) scale(1.15); opacity: 0; }
}
      `;
      document.head.appendChild(style);
    }

    for (let i = 0; i < 8; i += 1) {
      const particle = document.createElement('span');
      particle.textContent = i % 2 === 0 ? '❤' : '✦';
      applyStyles(particle, {
        position: 'absolute',
        left: `${14 + i * 28}px`,
        top: '66px',
        color: i % 2 === 0 ? '#ff8eb8' : '#8cf1ff',
        fontSize: i % 2 === 0 ? '14px' : '12px',
        pointerEvents: 'none',
        animation: `livebotFloatParticle ${600 + i * 80}ms ease-out forwards`,
      });
      host.appendChild(particle);
    }
  }
}
