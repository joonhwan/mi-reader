// static/logo.svg 를 바꾸면 `npm run icons` 로 확장 아이콘을 다시 만든다. Chrome 은 manifest 에 SVG 를 받지 않는다.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const logo = readFileSync('static/logo.svg', 'utf8');
const browser = await chromium.launch({ channel: 'chromium' });
const page = await browser.newPage();
for (const size of [16, 32, 48, 128]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px}</style>${logo}`);
  await page.screenshot({ path: `static/icons/${size}.png`, omitBackground: true });
}
await browser.close();
