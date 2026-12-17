
import { defineConfig } from 'vite'
import monkey from 'vite-plugin-monkey'
import obfuscator from 'vite-plugin-javascript-obfuscator'
import pkg from './package.json'


export default defineConfig({
	define: {
		__APP_VERSION__: JSON.stringify(pkg.version),
	},
	preview: {
		host: '0.0.0.0',
	},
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
			build: {
				fileName: 'douyin-livebot.user.js',
			},
			userscript: {
				name: '🤖 LiveBot｜抖音直播智能场控助手 🚀',
				namespace: 'https://github.com/TanMusong/livebot-assets',
				version: pkg.version,
				description: '🎤 专为抖音直播打造的智能场控机器人，支持进场欢迎、点赞感谢、礼物播报、AI自动回复、实时日志与可视化设置面板，让直播互动更轻松、更专业！',
				author: 'tms',
				license: 'MIT',
				supportURL: 'https://github.com/TanMusong/livebot-assets/issues',
				icon: 'https://raw.githubusercontent.com/TanMusong/douyin-livebot-userscripts/refs/heads/main/icon.png',
				match: ['https://live.douyin.com/*'],
				grant: ['GM_xmlhttpRequest', 'GM_getValue', 'GM_setValue', 'GM_deleteValue'],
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
				reservedNames: ['GM_xmlhttpRequest', 'GM_getValue', 'GM_setValue', 'GM_deleteValue'],
			},
		}),
	],
})

