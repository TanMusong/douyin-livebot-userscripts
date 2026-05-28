import { Bot } from './core/bot';
import { getUIManager, resetUIManager } from './ui/ui-manager';

const isValidLiveRoomPath = (pathname: string): boolean => /^\/\d+$/.test(pathname);

let botRef: Bot | null = null;

const deactivate = (): void => {
  botRef?.destroy();
  botRef = null;
  resetUIManager();
};

const activate = (): void => {
  if (botRef || !isValidLiveRoomPath(location.pathname)) {
    return;
  }
  const uiManager = getUIManager();
  uiManager.install();
  botRef = new Bot();
  void botRef.init();
};

const syncByRoute = (): void => {
  if (isValidLiveRoomPath(location.pathname)) {
    activate();
    return;
  }
  deactivate();
};

const hookHistory = (): void => {
  const wrap = (method: 'pushState' | 'replaceState'): void => {
    const original = history[method];
    history[method] = function patched(this: History, ...args: Parameters<History[typeof method]>) {
      const result = original.apply(this, args);
      syncByRoute();
      return result;
    } as History[typeof method];
  };
  wrap('pushState');
  wrap('replaceState');
  window.addEventListener('popstate', syncByRoute);
};

hookHistory();
syncByRoute();

