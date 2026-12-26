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

test('주소의 줄 표시는 서서히 사라지고, 다시 누르면 처음부터 보인다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '# 가\n\n나 **다** 라\n\n[다시](#L3)\n' });
  await page.goto(`${repo.url('a.md')}#L3`);
  const shown = () => page.evaluate(() => {
    const [range] = CSS.highlights.get('mi-target') ?? [];
    return range ? parseFloat(getComputedStyle(range.startContainer.parentElement!).getPropertyValue('--mi-fade')) : null;
  });
  await expect.poll(shown).toBe(100);
  await expect.poll(async () => { const now = await shown(); return now !== null && now > 0 && now < 100; }, { intervals: [30], timeout: 4000 }).toBe(true);
  await page.getByRole('link', { name: '다시', exact: true }).click();
  expect(await shown()).toBe(100);
  await page.waitForTimeout(1200); // 앞선 표시를 지우는 시각이 지나도 남아 있어야 한다
  expect(await shown()).toBe(100);
  await expect.poll(shown, { timeout: 4000 }).toBeNull();
});
