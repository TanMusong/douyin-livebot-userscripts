import { Bot } from './core/bot';
import { uiManager } from './ui/ui-manager';

const isLiveRoomPage = /^\/\d+$/.test(location.pathname);
if (isLiveRoomPage) {
    uiManager.install();
    const bot = new Bot();
    void bot.init();
}

