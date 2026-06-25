import { ROBOT_NAME_SELECTOR, STREAMER_NAME_SELECTOR } from './selectors';

interface IdentitySnapshot {
  robotName?: string;
  streamerName?: string;
}

export interface Identity {
  robotName: string;
  streamerName: string;
}

let runtimeRobotName = '';
let runtimeStreamerName = '';

export function loadIdentity(): Identity {
  return { robotName: runtimeRobotName, streamerName: runtimeStreamerName };
}

export function saveIdentity(partial: Partial<Identity>): void {
  if (partial.robotName !== undefined) {
    runtimeRobotName = partial.robotName;
  }
  if (partial.streamerName !== undefined) {
    runtimeStreamerName = partial.streamerName;
  }
}

function normalizeText(input: string | null | undefined): string | undefined {
  const value = (input ?? '').trim();
  return value ? value : undefined;
}

function resolveRobotName(): string | undefined {
  const node = document.querySelector<HTMLElement>(ROBOT_NAME_SELECTOR);
  return normalizeText(node?.textContent);
}

function resolveStreamerName(): string | undefined {
  const node = document.querySelector<HTMLAnchorElement>(STREAMER_NAME_SELECTOR);
  return normalizeText(node?.textContent);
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
