import type {
	BotChatEvent,
	BotEnterEvent,
	BotGiftEvent,
	BotHighLevelEnterEvent,
	BotLikeEvent
} from '../../types/chat';
import {
	GIFT_INFO_CONTAINER,
	GIFT_USERNAME,
	GIFT_SEND_TEXT,
	GIFT_COUNT_CONTAINER,
	GIFT_COUNT_SPAN,
	CHAT_MESSAGE,
	CHAT_USERNAME,
	CHAT_MENTION,
} from './selectors';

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

		// 第一步：在节点内查找礼物信息容器
		const giftContainer = node.querySelector<HTMLElement>(GIFT_INFO_CONTAINER);
		if (!giftContainer) {
			return undefined;
		}

		// 第二步：从容器中查找用户名
		const usernameElement = giftContainer.querySelector(GIFT_USERNAME);
		const username = usernameElement?.textContent?.trim();
		if (!username) {
			return undefined;
		}

		// 第三步：从容器中查找礼物信息元素
		const sendTextElement = giftContainer.querySelector(GIFT_SEND_TEXT);
		if (!sendTextElement) {
			return undefined;
		}

		// 第四步：从礼物信息中提取礼物名
		const giftSpan = sendTextElement.querySelector('span');
		const gift = giftSpan?.textContent?.trim();
		if (!gift) {
			return undefined;
		}

		// 第五步：查找数量
		const countContainer = node.querySelector(GIFT_COUNT_CONTAINER);
		const countSpan = countContainer?.querySelector(GIFT_COUNT_SPAN);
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


/**
 * 
 * @param node <div data-index="11">
	<div class="webcast-chatroom___item webcast-chatroom___item_new">
		<div class="Cl4EfhXg webcast-chatroom___item-wrapper">
			<div class="NkS2Invn"><span
					style="cursor: pointer; display: inline-block; height: 20px; vertical-align: middle;"><span
						class="eReAkD7x"><span class="uVbVarFF"><img alt=""
								src="https://p11-webcast.douyinpic.com/img/webcast/buff_icon_20250808_42.webp~tplv-obj.image"
								height="18"></span><span class="uVbVarFF"><img alt=""
								src="https://p3-webcast.douyinpic.com/img/webcast/league_icon_level_8.webp~tplv-obj.image"
								height="18"></span><span class="uVbVarFF">
							<div class="Xcty2VKE"
								style="border-image-source: url(&quot;https://p11-webcast.douyinpic.com/img/webcast/star_guard_advanced_badge_13_xmp.png~tplv-obj.image&quot;); border-image-slice: 0 28 0 60 fill; border-image-width: 0px 10px 0px 24px; height: 18px;">
								<div class="Z4YbqCTb">提子酱</div>
							</div>
						</span><span class="uVbVarFF"><img alt=""
								src="https://p3-webcast.douyinpic.com/img/webcast/subscribe_new_v3.png~tplv-obj.image"
								height="18"></span></span></span><span class="v8LY0gZF">婕雨：</span><span
					class="cL385mHb"><span class="_whhxXln" style="--hts-font-size: 20px;"><span
							class="hts-live-text-user"
							style="font-size: 14px; font-weight: 400; color: rgb(140, 231, 255);">@小助理</span><span
							class="webcast-chatroom___content-with-emoji-text"> 你还在啊</span></span></span></div>
		</div>
	</div>
</div>
 * @param robotName 
 * @returns 
 */
export function parseChatEvent(node: HTMLElement, robotName: string): BotChatEvent | undefined {
	const messageNode = node.querySelector(CHAT_MESSAGE);
	const usernameNode = node.querySelector(CHAT_USERNAME);
	const mentionNode = node.querySelector(CHAT_MENTION);
	const text = messageNode?.textContent ?? '';
	const username = usernameNode?.textContent?.replace(/[:：\s]+$/, '').trim();

	if (!username) {
		return undefined;
	}
	switch (true) {
		case mentionNode?.textContent?.includes(`@${robotName}`) ?? false:
			{
				const cleanedMessage = text
					.replace(`@${robotName}`, '')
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

		default:
			{
				const message = text.trim();
				if (!message) {
					return undefined;
				}
				return {
					type: 'chatMessage',
					username,
					message,
				};
			}
	}

}