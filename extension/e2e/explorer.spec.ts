import { basename } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

const tree = (page: Page) => page.getByRole('navigation', { name: '폴더 탐색기' });
const FILES = {
  'README.md': '# 읽어 보기\n', 'x.png': '', 'b#1.md': '# 샵\n', '100%.md': '# 퍼센트\n',
  'docs/설계 문서/design.md': '# 설계\n', 'docs/plan.md': '# 계획\n', 'src/notes.md': '# 메모\n', 'node_modules/p/README.md': '# 남의 것\n',
};

test('Git 루트부터 지금 문서까지 펼쳐 보인다', async ({ page, makeRepo }) => {
  const repo = makeRepo(FILES);
  await page.goto(repo.url('docs/설계 문서/design.md'));
  await expect(tree(page).getByRole('heading')).toHaveText(basename(repo.dir));
  await expect(tree(page).locator('li > :is(a, button)').filter({ visible: true })).toHaveText(
    ['docs', '설계 문서', 'design.md', 'plan.md', 'src', '100%.md', 'b#1.md', 'README.md', 'x.png']);
  await expect(tree(page).locator('[aria-current]')).toHaveText('design.md');
  await expect(tree(page).getByRole('button', { name: 'src' })).toHaveAttribute('aria-expanded', 'false');
});

test('폴더를 펼치고 문서를 연다', async ({ page, makeRepo }) => {
  const repo = makeRepo(FILES);
  await page.goto(repo.url('README.md'));
  const src = tree(page).getByRole('button', { name: 'src' });
  await src.click();
  await expect(tree(page).getByRole('link', { name: 'notes.md' })).toBeVisible();
  await src.click();
  await expect(tree(page).getByRole('link', { name: 'notes.md' })).toBeHidden();
  for (const [name, title] of [['b#1.md', '샵'], ['100%.md', '퍼센트']] as const) {
    await tree(page).getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
    await expect(tree(page).locator('[aria-current]')).toHaveText(name);
  }
});

test('html 은 새 탭에서 그대로 연다', async ({ page, ext, makeRepo }) => {
  const repo = makeRepo({
    'a.md': '[보고서](docs/보고서%201.html#끝) [다음](b.md) [웹](https://example.com/x.html)\n', 'b.md': '# 나\n',
    'docs/보고서 1.html': '<!doctype html><meta charset="utf-8"><h1>보고서</h1><p id="끝">끝</p><script>document.title = "스크립트도 돈다"</script>',
  });
  await page.goto(repo.url('a.md'));
  await tree(page).getByRole('button', { name: 'docs' }).click();
  const links = [tree(page).getByRole('link', { name: '보고서 1.html' }), page.locator('#mi-article').getByRole('link', { name: '보고서' })];
  for (const [i, link] of links.entries()) {
    const [opened] = await Promise.all([ext.waitForEvent('page'), link.click()]);
    await expect(opened).toHaveURL(repo.url('docs/보고서 1.html') + (i ? `#${encodeURIComponent('끝')}` : ''));
    await expect(opened).toHaveTitle('스크립트도 돈다');
    await expect(opened.locator('.mi-explorer')).toHaveCount(0);
    await opened.close();
  }
  await expect(page).toHaveURL(repo.url('a.md'));
  for (const name of ['다음', '웹']) await expect(page.getByRole('link', { name, exact: true })).not.toHaveAttribute('target');
});

test('.git 이 파일이어도 루트를 찾는다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ '.git': 'gitdir: D:/x\n', 'docs/a.md': '# 가\n' }, { git: false });
  await page.goto(repo.url('docs/a.md'));
  await expect(tree(page).getByRole('heading')).toHaveText(basename(repo.dir));
});

test('저장소가 아니면 문서가 있는 폴더부터 보인다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'docs/a.md': '# 가\n', 'b.md': '# 나\n' }, { git: false });
  await page.goto(repo.url('docs/a.md'));
  await expect(tree(page).getByRole('heading')).toHaveText('docs');
  await expect(tree(page).getByRole('link')).toHaveText(['a.md']);
});

test('폴더를 읽지 못해도 본문은 보인다', async ({ page, ext, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '# 가\n' });
  const [worker] = ext.serviceWorkers();
  await worker!.evaluate(() => {
    const original = self.fetch;
    self.fetch = async (input, init) => (String(input).endsWith('/') ? new Response('<html></html>') : original(input, init));
    (self as unknown as { restore(): void }).restore = () => { self.fetch = original; };
  });
  try {
    await page.goto(repo.url('a.md'));
    await expect(page.locator('#mi-article h1')).toHaveText('가');
    await expect(tree(page)).toHaveText('폴더를 읽지 못했습니다');
  } finally {
    await worker!.evaluate(() => (self as unknown as { restore(): void }).restore());
  }
});
