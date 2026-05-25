import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '..');
const distDir = resolve(rootDir, 'dist');
const scriptSource = resolve(distDir, 'live-bot.user.js');
const pageSource = resolve(rootDir, 'page', 'index.html');
const pageDistDir = resolve(rootDir, 'dist-page');
const scriptTarget = resolve(pageDistDir, 'live-bot.user.js');
const pageTarget = resolve(pageDistDir, 'index.html');

if (!existsSync(scriptSource)) {
  throw new Error(`Missing userscript build output: ${scriptSource}`);
}

if (!existsSync(pageSource)) {
  throw new Error(`Missing page template: ${pageSource}`);
}

mkdirSync(pageDistDir, { recursive: true });
copyFileSync(scriptSource, scriptTarget);

const template = readFileSync(pageSource, 'utf8');
const rendered = template.replaceAll('__SCRIPT_URL__', './live-bot.user.js');
writeFileSync(pageTarget, rendered, 'utf8');

console.log('[build-page] Wrote dist-page/index.html and dist-page/live-bot.user.js');
