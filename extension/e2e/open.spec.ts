import { expect, test } from './fixtures.ts';

test('md 를 열면 본문이 뜬다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'docs/설계 문서/a.md': '# 제목\n' });
  await page.goto(repo.url('docs/설계 문서/a.md'));
  await expect(page.locator('#mi-article')).toContainText('제목');
});

test('CP949 문서도 읽는다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': Buffer.from([0xb0, 0xa1, 0x8c, 0x63]) });
  await page.goto(repo.url('a.md'));
  await expect(page.locator('#mi-article')).toContainText('가똠');
});
