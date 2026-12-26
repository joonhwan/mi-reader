// README 에 넣는 로고와 화면을 docs/images 에 만든다. 화면이 바뀌면 빌드한 뒤 `npm run readme-images` 로 다시 찍는다.
import { chromium } from '@playwright/test';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const OUT = resolve('../docs/images');
const TEXTS = {
  ko: { ui: { note: '메모', save: '저장', copy: '복사', count: '메모 2개' }, memos: [['3회까지 재시도합니다', '5회로 늘리는 게 어떨까요?'], ['10분 뒤 다시 시도', '점검 시간을 알 수 있나요?']], pick: '멱등 키를 꼭 함께 보냅니다' },
  en: { ui: { note: 'Note', save: 'Save', copy: 'Copy', count: '2 notes' }, memos: [['Retry up to 3 times', 'How about 5?'], ['Retry in 10 minutes', 'Do we know when it ends?']], pick: 'send the idempotency key' },
};

const temp = mkdtempSync(join(tmpdir(), 'mi-readme-'));
const dist = resolve('dist');
const context = await chromium.launchPersistentContext(join(temp, 'profile'), {
  channel: 'chromium', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2,
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
});
try {
  const page = await context.newPage();
  const logo = readFileSync('static/logo.svg', 'utf8');
  for (const [theme, color] of [['light', '#1f2430'], ['dark', '#dde1e8']]) {
    // 글자 모양은 style.css 의 .mi-wordmark 와 같다.
    await page.setContent(`<style>body{margin:0}div{display:inline-flex;align-items:center;gap:20px;padding:4px;color:${color};font:52px/64px "Segoe UI",system-ui,sans-serif}
      svg{width:64px}b{margin-right:.16em;font-weight:900}</style><div>${logo}<span><b>mi</b>reader</span></div>`);
    await page.locator('div').screenshot({ path: join(OUT, `logo-${theme}.png`), omitBackground: true });
  }

  const select = text => page.evaluate(text => {
    const walker = document.createTreeWalker(document.querySelector('#mi-article'), NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const at = node.data.indexOf(text);
      if (at >= 0) return getSelection().setBaseAndExtent(node, at, node, at + text.length);
    }
    throw new Error(text);
  }, text);
  const button = name => page.getByRole('button', { name, exact: true });
  const shoot = async (name, height = 800) => {
    await page.mouse.move(640, 790);
    await page.waitForTimeout(400); // 테마를 바꾸면 mermaid 그림을 다시 그린다
    await page.screenshot({ path: join(OUT, `${name}.png`), clip: { x: 0, y: 0, width: 1280, height } });
  };
  const [worker = await context.waitForEvent('serviceworker')] = context.serviceWorkers();
  for (const [lang, { ui, memos, pick }] of Object.entries(TEXTS)) {
    const repo = join(temp, lang, 'order-service');
    cpSync(join('scripts/sample', lang), repo, { recursive: true });
    mkdirSync(join(repo, '.git'));
    const url = path => pathToFileURL(join(repo, path)).href;
    await worker.evaluate(language => chrome.storage.local.set({ ui: { language } }), lang);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(url('docs/payment-retry.md'));
    await page.locator('#mi-article svg').waitFor();
    for (const [text, note] of memos) {
      await select(text);
      await button(ui.note).click();
      await page.getByRole('textbox', { name: ui.note }).fill(note);
      await button(ui.save).click();
      await page.getByRole('textbox', { name: ui.note }).waitFor({ state: 'hidden' });
    }
    await button(ui.count).click();
    await select(pick);
    await button(ui.copy).waitFor();
    await shoot(`${lang}-light`);
    await page.emulateMedia({ colorScheme: 'dark' });
    await shoot(`${lang}-dark`);
    await page.goto(`${url('src/retry.ts')}#L13`);
    await page.locator('[data-l="13"]').waitFor();
    await shoot(`${lang}-code`, 460);
  }
} finally {
  await context.close();
  rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
}
