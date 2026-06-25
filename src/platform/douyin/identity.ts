interface IdentitySnapshot {
  robotName?: string;
  streamerName?: string;
}

function normalizeText(input: string | null | undefined): string | undefined {
  const value = (input ?? '').trim();
  return value ? value : undefined;
}

function resolveRobotName(): string | undefined {
  const byClass = Array.from(document.querySelectorAll<HTMLElement>('a.hY8lWHgA.ChwkdccW'));
  if (byClass.length === 1) {
    const text = normalizeText(byClass[0].textContent);
    if (text) {
      return text;
    }
  }

  const byHref = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href="//www.douyin.com/user/self"]'))
    .filter((node) => node.childElementCount === 0);
  if (byHref.length === 1) {
    return normalizeText(byHref[0].textContent);
  }

  return undefined;
}

function resolveStreamerName(): string | undefined {
  const node = document.querySelector<HTMLAnchorElement>('a[data-e2e="live-room-nickname"]');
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
