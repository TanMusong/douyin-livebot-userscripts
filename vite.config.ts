
import { defineConfig } from 'vite'
import monkey from 'vite-plugin-monkey'
import obfuscator from 'vite-plugin-javascript-obfuscator'


export default defineConfig({
	build: {
		minify: 'terser',

		terserOptions: {
			compress: {
				drop_console: true,
				drop_debugger: true,
			},

			format: {
				comments: false,
			},
		},
	},

	plugins: [
		monkey({
			entry: 'src/main.ts',
			userscript: {
				name: 'LiveBot',
				namespace: 'mailto:tanmusong@protonmail.com',
				version: '0.1.0',
				description: '抖音直播间自动化助手，支持欢迎、点赞、礼物、AI回复与日志设置面板。',
				author: 'tms',
				license: 'MIT',
				match: ['https://live.douyin.com/*'],
				grant: ['GM_xmlhttpRequest']
			}
		}),

		obfuscator({
			options: {
				compact: true,
				stringArray: true,
				stringArrayEncoding: ['base64'],
				stringArrayThreshold: 0.75,
				identifierNamesGenerator: 'hexadecimal',
				selfDefending: false,
				reservedNames: ['GM_xmlhttpRequest'],
			},
		}),
	],
})

