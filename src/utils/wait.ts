export function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function waitForElement(
	selector: string,
	timeout: number = 10000,
): Promise<Element | null> {
	return new Promise((resolve) => {
		const startTime = Date.now();
		const interval = window.setInterval(() => {
			const element = document.querySelector(selector);
			if (element) {
				window.clearInterval(interval);
				resolve(element);
			} else if (Date.now() - startTime > timeout) {
				window.clearInterval(interval);
				resolve(null);
			}
		}, 250);
	});
}
