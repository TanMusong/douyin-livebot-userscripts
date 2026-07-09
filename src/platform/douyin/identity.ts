import { ROBOT_NAME_SELECTOR, STREAMER_NAME_SELECTOR } from './selectors';
import { GM_getValue, GM_setValue } from '$';

const STREAMER_NAME_STORAGE = 'livebot_streamer_name';

interface IdentitySnapshot {
  robotName?: string;
  streamerName?: string;
}

export interface Identity {
  robotName: string;
  streamerName: string;
}

let runtimeRobotName = '';

export function getRoomId(): string {
  return location.pathname.replace(/^\/+/, '') || '';
}

export function getRoomUrl(): string {
  const roomId = getRoomId();
  return roomId ? `https://live.douyin.com/${roomId}` : '';
}

type IdentityListener = () => void;
const identityListeners: IdentityListener[] = [];

export function onIdentityChange(listener: IdentityListener): () => void {
  identityListeners.push(listener);
  return () => {
    const idx = identityListeners.indexOf(listener);
    if (idx >= 0) identityListeners.splice(idx, 1);
  };
}

export function loadIdentity(): Identity {
  return {
    robotName: runtimeRobotName,
    streamerName: GM_getValue(STREAMER_NAME_STORAGE, '') as string,
  };
}

export function saveIdentity(partial: Partial<Identity>): void {
  if (partial.robotName !== undefined) {
    runtimeRobotName = partial.robotName;
  }
  if (partial.streamerName !== undefined) {
    GM_setValue(STREAMER_NAME_STORAGE, partial.streamerName);
  }
  for (const l of identityListeners.slice()) {
    try { l(); } catch {}
  }
}

function normalizeText(input: string | null | undefined): string | undefined {
  const value = (input ?? '').trim();
  return value ? value : undefined;
}

function getDirectText(node: Element): string {
  let text = '';
  for (const child of node.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      text += child.textContent;
    }
  }
  return text.trim();
}

function resolveRobotName(): string | undefined {
  // 方式1：精确 class 匹配
  const byClass = document.querySelector<HTMLElement>(ROBOT_NAME_SELECTOR);
  if (byClass) {
    const text = normalizeText(byClass.textContent);
    if (text) {
      return text;
    }
  }

  // 方式2：通过 href 降级查找（无子元素的自我链接）
  const byHref = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href="//www.douyin.com/user/self"]'))
    .filter((node) => node.childElementCount === 0);
  if (byHref.length === 1) {
    return normalizeText(byHref[0].textContent);
  }

  return undefined;
}

function resolveStreamerName(): string | undefined {
  const node = document.querySelector<HTMLAnchorElement>(STREAMER_NAME_SELECTOR);
  if (!node) {
    return undefined;
  }
  return normalizeText(getDirectText(node)) || normalizeText(node.textContent);
}

export function resolveDouyinIdentity(): IdentitySnapshot {
  return {
    robotName: resolveRobotName(),
    streamerName: resolveStreamerName(),
  };
}

export function waitForStreamerName(timeout = 20000): Promise<string> {
  return new Promise((resolve) => {
    const existing = resolveStreamerName();
    if (existing) {
      resolve(existing);
      return;
    }

    const observer = new MutationObserver(() => {
      const next = resolveStreamerName();
      if (!next) {
        return;
      }
      cleanup();
      resolve(next);
    });

    const timer = window.setTimeout(() => {
      cleanup();
      resolve('');
    }, timeout);

    const cleanup = (): void => {
      observer.disconnect();
      window.clearTimeout(timer);
    };

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  });
}

export function waitForRobotName(timeout = 20000): Promise<string> {
  return new Promise((resolve) => {
    const existing = resolveRobotName();
    if (existing) {
      resolve(existing);
      return;
    }

    const observer = new MutationObserver(() => {
      const next = resolveRobotName();
      if (!next) {
        return;
      }
      cleanup();
      resolve(next);
    });

    const timer = window.setTimeout(() => {
      cleanup();
      resolve('');
    }, timeout);

    const cleanup = (): void => {
      observer.disconnect();
      window.clearTimeout(timer);
    };

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  });
}
