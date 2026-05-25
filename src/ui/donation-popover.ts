import { applyStyles, uiTheme } from './styles';
import wxQrcode from '../../res/wx_qrcode.png?inline';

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
      width: '320px',
      height: '320px',
      background: 'linear-gradient(155deg, rgba(22, 31, 61, 0.9), rgba(10, 16, 34, 0.94))',
      border: `1px solid ${uiTheme.border}`,
      borderRadius: '16px',
      boxShadow: '0 24px 52px rgba(0,0,0,0.45), 0 0 0 1px rgba(130,167,255,0.22) inset',
      padding: '14px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      gap: '10px',
      overflow: 'hidden',
      backdropFilter: 'blur(12px)',
      animation: 'livebotDonateCardIn 260ms ease-out',
      transformOrigin: 'top center',
      boxSizing: 'border-box',
    });

    const rect = anchor.getBoundingClientRect();
    const viewportPadding = 10;
    const left = Math.min(
      Math.max(viewportPadding, rect.left),
      Math.max(viewportPadding, window.innerWidth - 320 - viewportPadding),
    );
    const top = rect.top - 320 < viewportPadding
      ? Math.min(window.innerHeight - 320 - viewportPadding, rect.bottom + 8)
      : rect.top - 320;
    card.style.left = `${left}px`;
    card.style.top = `${Math.max(viewportPadding, top)}px`;

    const title = document.createElement('div');
    title.textContent = '微信赞赏';
    applyStyles(title, {
      color: uiTheme.text,
      fontSize: '13px',
      fontWeight: '700',
      letterSpacing: '0.3px',
      textAlign: 'center',
    });

    const preview = document.createElement('div');
    applyStyles(preview, {
      border: `1px solid ${uiTheme.borderMuted}`,
      borderRadius: '14px',
      background: 'linear-gradient(180deg, rgba(13,20,40,0.82), rgba(9,14,30,0.84))',
      padding: '10px',
      display: 'flex',
      flexDirection: 'column',
      flex: '1',
      justifyContent: 'center',
      gap: '8px',
      alignItems: 'center',
    });

    const qrFake = document.createElement('div');
    applyStyles(qrFake, {
      width: '196px',
      height: '196px',
      borderRadius: '10px',
      background:
        'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(232,242,255,0.95))',
      border: `1px solid rgba(130,167,255,0.36)`,
      boxShadow: 'inset 0 0 0 1px rgba(130,167,255,0.2)',
      display: 'grid',
      placeItems: 'center',
    });

    const qrImage = document.createElement('img');
    qrImage.src = wxQrcode;
    qrImage.alt = '微信赞赏二维码';
    applyStyles(qrImage, {
      width: '168px',
      height: '168px',
      borderRadius: '6px',
      objectFit: 'cover',
      display: 'block',
    });
    qrFake.appendChild(qrImage);

    preview.append(qrFake);

    const tip = document.createElement('div');
    tip.textContent = '您的赞赏将帮助程序持续更新';
    applyStyles(tip, {
      marginTop: '0',
      fontSize: '12px',
      lineHeight: '1.35',
      color: uiTheme.textDim,
      textAlign: 'center',
    });

    this.ensureAnimationStyles();
    card.append(title, preview, tip);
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

  private ensureAnimationStyles(): void {
    const styleId = 'livebot-donation-popover-style';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
@keyframes livebotDonateCardIn {
  0% { transform: translateY(10px) scale(0.96); opacity: 0; }
  100% { transform: translateY(0) scale(1); opacity: 1; }
}
      `;
      document.head.appendChild(style);
    }
  }
}
