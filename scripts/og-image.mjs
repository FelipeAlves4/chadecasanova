/** Gera public/og-image.jpg e o ícone do iPhone com a identidade do projeto. */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const font = (file) => readFileSync(new URL(`../node_modules/@fontsource/rosarivo/files/${file}`, import.meta.url)).toString('base64');
const icon = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');

const og = `<style>
  @font-face { font-family: R; src: url(data:font/woff2;base64,${font('rosarivo-latin-400-normal.woff2')}) }
  @font-face { font-family: R; font-style: italic; src: url(data:font/woff2;base64,${font('rosarivo-latin-400-italic.woff2')}) }
  body { margin: 0; width: 1200px; height: 630px; background: #d5decd; color: #28352a; font-family: R; position: relative; overflow: hidden }
  h1 { font-weight: 400; font-size: 104px; line-height: 1.02; margin: 0; position: absolute; left: 88px; top: 172px; width: 600px }
  p { font-style: italic; font-size: 40px; margin: 0; position: absolute; left: 92px; top: 420px }
  svg { position: absolute; right: 90px; top: 0; height: 590px }
</style>
<h1>Chá de<br>casa nova</h1><p>Lista de presentes</p>
<svg viewBox="0 -90 480 650">
  <path fill="#4b5f49" fill-rule="evenodd" d="M206 8.5a56 56 0 0 1 68 0l182 137a56 56 0 0 1 22 45V528a30 30 0 0 1-30 30H32a30 30 0 0 1-30-30V190.5a56 56 0 0 1 22-45zM240 58a19 19 0 1 0 0 38a19 19 0 1 0 0-38z"/>
  <path fill="#e2cdab" d="M190 558V404a50 50 0 0 1 100 0v154z"/><circle cx="270" cy="474" r="6" fill="#5a3e23"/>
  <g fill="#f3eee3"><rect x="72" y="262" width="80" height="104" rx="6"/><rect x="328" y="262" width="80" height="104" rx="6"/><rect x="200" y="190" width="80" height="84" rx="6"/></g>
  <path stroke="#4b5f49" stroke-width="6" d="M112 262v104M72 314h80M368 262v104M328 314h80M240 190v84M200 232h80"/>
  <g fill="none" stroke="#cfb287" stroke-linecap="round"><path stroke-width="10" d="M60 372h104M316 372h104M188 280h104"/><circle cx="240" cy="77" r="22" stroke-width="6"/><path stroke-width="5" d="M237 55C229 6 214-44 206-140M243 55C250 10 262-44 272-140"/></g>
</svg>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(og);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/og-image.jpg', type: 'jpeg', quality: 88 });
await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(`<style>body{margin:0;background:#d5decd;display:grid;place-items:center;height:180px}svg{width:136px}</style>${icon}`);
await page.screenshot({ path: 'public/apple-touch-icon.png' });
await browser.close();
