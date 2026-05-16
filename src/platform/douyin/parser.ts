import type {
	BotChatEvent,
	BotEnterEvent,
	BotGiftEvent,
	BotHighLevelEnterEvent,
	BotLikeEvent
} from '../../types/chat';

export function parseEnterEvent(node: HTMLElement): BotEnterEvent | undefined {
	const messageText = node.textContent ?? '';
	if (!messageText.includes('来了')) {
		return undefined;
	}

	const spans = node.querySelectorAll<HTMLSpanElement>('span');
	let username = '';
	for (const span of spans) {
		const text = span.textContent ?? '';
		if (text.includes('来了') && span.previousElementSibling) {
			username = (span.previousElementSibling.textContent ?? '').trim();
			break;
		}
	}

	if (!username) {
		return undefined;
	}


	return {
		type: 'enter',
		username,
	};
}

export function parseHighLevelEnterEvent(node: HTMLElement): BotHighLevelEnterEvent | undefined {
	const text = node.textContent ?? '';
	let username = undefined;
	switch (true) {
		case text.includes('闪亮登场'):
			username = text.replace('闪亮登场', '').trim();
			break;
		case text.includes('加入了直播间'):
			username = text.replace('加入了直播间', '').trim();
			break;
		case text.includes('进入了直播间'):
			username = text.replace('进入了直播间', '').trim();
			break;
	}

	if (!username) {
		return undefined;
	}

	return {
		type: 'highLevelEnter',
		username,
	};
}

export function parseLikeEvent(node: HTMLElement): BotLikeEvent | undefined {
	const text = node.textContent ?? '';
	if (!text.includes('为主播点赞了')) {
		return undefined;
	}

	const spans = node.querySelectorAll<HTMLSpanElement>('span');
	let username = '';
	for (const span of spans) {
		const content = span.textContent ?? '';
		if (content.includes('为主播点赞了') && span.previousElementSibling) {
			username = (span.previousElementSibling.textContent ?? '').trim().replace(/：$/, '').replace(/:$/, '');
			break;
		}
	}

	if (!username) {
		return undefined;
	}

	return {
		type: 'like',
		username,
	};
}



/**
 * 
 * @param node <div class="L2b9fZRi q6CFAB_8 cUyzGOvM"><div class="btjeRr_1" style="background-image: url(&quot;https://p11-webcast.douyinpic.com/img/webcast/baeee12ec1b35cf2a7f2a20d910b13d4.png~tplv-obj.image&quot;);"><div class="jM0ftSmS"><img src="https://p3.douyinpic.com/aweme/100x100/aweme-avatar/tos-cn-i-0813c000-ce_oUAeEniBA2vEgybAP15HAOpIrAixCeAARtCUIw.jpeg?from=3067671334"></div><div class="w7ExHwcb"><div class="R3NQhqW2"><div class="P8WJFHfQ">小助理</div></div><div class="H1X5W105">送<span class="UYA_fu_6">小心心</span></div></div><div class="rUafhWtz"><img src="https://p3-webcast.douyinpic.com/img/webcast/7ef47758a435313180e6b78b056dda4e.png~tplv-obj.png"></div></div><div class="H3d4pQzL"><div class="BL_H21W6"><img class="wzGP4vhv" src="" alt="combo animation"></div><div class="i2wdcJrD"><span class="Mu_P4zFQ">x</span><span class="PcBvEQw9">1</span></div></div></div>
 * @returns 
 */
export function parseGiftEvent(
	node: HTMLElement,
): BotGiftEvent | undefined {
	try {
		// console.log(`尝试解析礼物事件，节点内容：${node.outerHTML}`);

		// 第一步：查找包含"送"的元素（通常是 H1X5W105）
		const sendTextElement = Array.from(node.querySelectorAll<HTMLElement>('div, span')).find(
			(el) => (el.textContent ?? '').includes('送'),
		);
		if (!sendTextElement) {
			return undefined;
		}

		// 第二步：从"送"所在元素中提取礼物名（应在其直接 span 子元素中）
		const giftSpan = sendTextElement.querySelector('span');
		const gift = giftSpan?.textContent?.trim();
		if (!gift) {
			return undefined;
		}

		// 第三步：向上查找用户名（应在 P8WJFHfQ 类名的 div 中）
		const usernameElement = node.querySelector('[class*="P8WJFHfQ"]');
		const username = usernameElement?.textContent?.trim();
		if (!username) {
			return undefined;
		}

		// 第四步：查找数量（应在 PcBvEQw9 类名的 span 中，或格式为 "x数字"）
		const countSpan = node.querySelector('[class*="PcBvEQw9"]');
		const countText = countSpan?.textContent?.trim();
		const count = countText ? Number.parseInt(countText, 10) : 1;

		return {
			type: 'gift',
			username,
			gift,
			count,
		};
	} catch {
		return undefined;
	}
}


export function parseChatEvent(node: HTMLElement, robotName: string): BotChatEvent | undefined {
	const text = node.textContent ?? '';

	switch (true) {
		case text.includes(`@${robotName}`):
			{
				const spans = node.querySelectorAll<HTMLSpanElement>('span');
				let username = '';
				for (const span of spans) {
					const content = (span.textContent ?? '').trim();
					if (content.includes('：') && !content.includes('@') && !content.includes(robotName)) {
						username = content.replace(/：$/, '').replace(/:$/, '').trim();
						break;
					}
				}

				if (!username) {
					return undefined;
				}

				const cleanedMessage = text
					.replace(`@${robotName}`, '')
					.replace(username, '')
					.replace(/^[:：\s]+/, '')
					.trim();

				if (!cleanedMessage) {
					return undefined;
				}

				return {
					type: 'mention',
					username,
					message: cleanedMessage,
				};
			}
	}

	return undefined;

}