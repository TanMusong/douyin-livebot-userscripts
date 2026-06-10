import {
	CHAT_INPUT_CONTAINER_SELECTOR,
	CHAT_INPUT_EDITABLE_SELECTOR,
	SEND_BUTTON_SELECTOR,
} from './selectors';
import { log } from '../../utils/logger';
import { sleep } from '../../utils/wait';
import { Module } from '../../shared/modules';
import { loadConfig } from '../../config/store';



export async function sendMessage(message: string, module: Module): Promise<void> {

	const config = loadConfig();
	if (config.debugMode) {
		log.info(module, `[调试模式] 填充消息: ${message}`);
		return;
	}


	const chatInputContainer = document.querySelector<HTMLElement>(CHAT_INPUT_CONTAINER_SELECTOR);
	if (!chatInputContainer) {
		log.warn(module, '未找到聊天输入框容器');
		return;
	}

	const inputBox = chatInputContainer.querySelector<HTMLElement>(CHAT_INPUT_EDITABLE_SELECTOR);
	if (!inputBox) {
		log.warn(module, '未找到聊天输入框');
		return;
	}

	inputBox.textContent = message;
	inputBox.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
	inputBox.dispatchEvent(new Event('compositionend', { bubbles: true }));

	await sleep(300);

	const sendButton = chatInputContainer.querySelector<HTMLElement>(SEND_BUTTON_SELECTOR);
	if (!sendButton) {
		log.warn(module, '未找到发送按钮');
		return;
	}

	const disabled = sendButton.hasAttribute('disabled') || sendButton.classList.contains('disable');
	if (disabled) return;
	sendButton.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
	log.info(module, `消息已发送: ${message}`);
}
