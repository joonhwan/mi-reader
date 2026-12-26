import { chromium } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from './fixtures.ts';

const DOC = '# Title\n\nsome words here\n\n> [!NOTE]\n> hello\n';

test('영어를 고르면 쓰던 메모를 저장하고 화면을 영어로 바꾼다', async ({ page, ext, makeRepo, readClipboard }) => {
  const repo = makeRepo({ 'docs/a.md': DOC });
  await page.goto(repo.url('docs/a.md'));
  await page.getByText('some words here').dblclick();
  await page.getByRole('button', { name: '메모', exact: true }).click();
  await page.getByRole('textbox', { name: '메모' }).fill('half written');
  await page.getByRole('button', { name: '설정' }).click();
  await expect(page.getByRole('radio', { name: '한국어' })).toBeChecked();
  await page.getByRole('dialog', { name: '설정' }).getByText('English', { exact: true }).click();

  await expect(page.getByRole('button', { name: '1 note' })).toBeVisible();
  for (const name of ['Theme: System', 'Settings', 'Help', 'Collapse explorer', 'Collapse outline', 'Docs only', 'All files', 'Copy all'])
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
  expect(await page.locator('.mi-alert').evaluate(e => getComputedStyle(e, '::before').content)).toBe('"Note"');
  await page.getByRole('button', { name: '1 note' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.keyboard.press('Escape');
  // 화면에 한국어가 남지 않았는지 본다. 언어를 고르는 칸은 일부러 두 언어로 적는다.
  const left = await page.evaluate(() => {
    const attributes = [...document.querySelectorAll('body *')].flatMap(e => [e.getAttribute('title'), e.getAttribute('aria-label'), e.getAttribute('placeholder')]);
    return [...attributes, ...document.body.textContent.split('\n')].filter(text => /[가-힣]/.test((text ?? '').replace('언어 / Language한국어', '')));
  });
  expect(left).toEqual([]);

  repo.write('docs/a.md', '# Title\n\ngone\n');
  await expect(page.getByText('Location lost')).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Copy all' }).click();
  await expect(page.getByRole('status')).toHaveText('Copied 1 note');
  expect(await readClipboard()).toMatch(/^docs\/a\.md \(location lost, was line 3\) "\w+"\n {2}→ half written$/);

  // 패널을 가장 좁게 줄여도 영어 이름이 넘치지 않는다
  const grip = page.getByRole('separator', { name: 'Explorer width' });
  for (let i = 0; i < 5; i++) await grip.press('ArrowLeft');
  const last = (await page.getByRole('button', { name: 'All files' }).boundingBox())!;
  expect(last.x + last.width).toBeLessThanOrEqual(180);
  expect(last.height).toBeLessThan(30);

  const [help] = await Promise.all([ext.waitForEvent('page'), page.getByRole('button', { name: 'Help' }).click()]);
  await expect(help).toHaveTitle('mi-reader Help');
  await expect(help.getByRole('heading', { name: 'mi-reader Help', level: 1 })).toBeVisible();
  expect((await help.locator('#mi-article').textContent())!).not.toMatch(/[가-힣]/);
  await help.close();
});

for (const [lang, name] of [['en-US', 'Settings'], ['ja', 'Settings'], ['ko', '설정']] as const) {
  test(`처음에는 Chrome 의 언어를 따른다: ${lang}`, async ({ makeRepo }) => {
    const repo = makeRepo({ 'a.md': DOC });
    const profile = mkdtempSync(join(tmpdir(), 'mi-lang-'));
    const dist = resolve('dist');
    const context = await chromium.launchPersistentContext(profile, {
      // locale 을 정하지 않으면 Playwright 가 페이지의 언어를 en-US 로 흉내 낸다.
      channel: 'chromium', locale: lang, args: [`--lang=${lang}`, `--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
    });
    try {
      const page = await context.newPage();
      await page.goto(repo.url('a.md'));
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    } finally {
      await context.close();
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    }
  });
}
