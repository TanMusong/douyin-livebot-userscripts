
import { defineConfig } from 'vite'
import monkey from 'vite-plugin-monkey'
import obfuscator from 'vite-plugin-javascript-obfuscator'

const isProd = true;//process.env.NODE_ENV === 'production'

export default defineConfig({
  build: {
    minify: 'terser',

    terserOptions: {
      compress: {
        drop_console: false,
        drop_debugger: isProd,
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
        match: ['https://live.douyin.com/*'],
        grant: ['GM_xmlhttpRequest']
      }
    }),

    isProd && obfuscator({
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
  ].filter(Boolean),
})