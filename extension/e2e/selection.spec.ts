import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

// 낱말 `w숫자` 는 자기 줄 번호를 뜻한다.
const SRC = `---
title: w2
---
# 제목 w4

첫 줄 w6 이고
둘째 줄 **굵게 w7** 이고
셋째 줄 \`코드 w8\` 끝

- 항목 w10
  이어진 줄 w11
  - 안쪽 [링크 w12](http://x.y/w99) 링크뒤
- [ ] 할 일 w13

| 칸 | 값 w15 |
|---|---|
| 가 | 나 w17 |
| 다 | 라 w18 |

> 인용 w20
> 이어짐 w21

\`\`\`js
const w24 = 1;

const w26 = 2;
\`\`\`

<div>블록 w29</div>

<details open><summary>접기</summary>

안쪽 문단 w33

</details>

> [!NOTE]
> 알림 w38

같은 말
같은 말 w41
같은 말
`;
const WORDS = [4, 6, 7, 8, 10, 11, 12, 13, 15, 17, 18, 20, 21, 24, 26, 29, 33, 38, 41];

async function box(page: Page, n: number, word = `w${n}`) {
  return page.evaluate(word => {
    const walker = document.createTreeWalker(document.querySelector('#mi-article')!, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode() as Text | null);) {
      const at = node.data.search(new RegExp(`${word}(?!\\d)`));
      if (at < 0) continue;
      node.parentElement!.scrollIntoView({ block: 'center' });
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + word.length);
      const { left, right, top, bottom } = range.getBoundingClientRect();
      return { left, right, x: (left + right) / 2, y: (top + bottom) / 2 };
    }
    throw new Error(word);
  }, word);
}
const lines = (page: Page) => page.locator('#mi-article');

for (const [name, eol, bom] of [['LF', '\n', ''], ['BOM+CRLF', '\r\n', '\uFEFF']] as const) {
  test.describe(name, () => {
    test.beforeEach(async ({ page, makeRepo }) => {
      const repo = makeRepo({ 'a.md': bom + SRC.replaceAll('\n', eol) });
      await page.setViewportSize({ width: 1400, height: 2800 });
      await page.goto(repo.url('a.md'));
      await expect(page.locator('#mi-article h1')).toBeVisible();
    });

    test('두 번 클릭', async ({ page }) => {
      for (const n of WORDS) {
        // 링크를 누르면 이동하므로 그 줄에서는 링크 뒤의 글자를 누른다
        const { x, y } = await box(page, n, n === 12 ? '링크뒤' : undefined);
        await page.mouse.dblclick(x, y);
        await expect(lines(page), `w${n}`).toHaveAttribute('data-selected-lines', `${n}-${n}`);
      }
    });
    test('끌기', async ({ page }) => {
      for (const [a, b] of [[6, 8], [7, 12], [10, 13], [15, 18], [17, 18], [20, 26], [24, 26], [8, 33], [26, 33], [4, 41]] as const) {
        const [from, to] = [await box(page, a), await box(page, b)];
        await page.evaluate(() => getSelection()!.removeAllRanges());
        await page.mouse.move(from.left + 1, from.y);
        await page.mouse.down();
        await page.mouse.move(to.right - 1, to.y, { steps: 4 });
        await page.mouse.up();
        await expect(lines(page), `w${a}-w${b}`).toHaveAttribute('data-selected-lines', `${a}-${b}`);
      }
    });
    test('세 번 클릭은 다음 블록을 섞지 않는다', async ({ page }) => {
      for (const [n, want] of [[4, '4-4'], [6, '6-8'], [18, '18-18'], [21, '20-21'], [33, '33-33']] as const) {
        const { x, y } = await box(page, n);
        await page.mouse.click(x, y, { clickCount: 3 });
        await expect(lines(page), `w${n}`).toHaveAttribute('data-selected-lines', want);
      }
    });
    test('Ctrl+A 는 본문 처음부터 끝까지', async ({ page }) => {
      await page.keyboard.press('Control+A');
      await expect(lines(page)).toHaveAttribute('data-selected-lines', '4-42');
    });
    test('본문 밖에 걸친 선택은 본문만 센다', async ({ page }) => {
      const select = (inside: boolean) => page.evaluate(inside => {
        let outside = document.querySelector('#outside');
        if (!outside) {
          outside = document.createElement('p');
          outside.id = 'outside';
          outside.textContent = '본문 밖';
          document.body.prepend(outside);
        }
        const range = document.createRange();
        range.setStart(outside.firstChild!, 0);
        if (inside) range.setEndAfter(document.querySelector('#mi-article h1')!);
        else range.setEnd(outside.firstChild!, 2);
        getSelection()!.removeAllRanges();
        getSelection()!.addRange(range);
      }, inside);
      await select(true);
      await expect(lines(page)).toHaveAttribute('data-selected-lines', '4-4');
      await select(false);
      await expect(lines(page)).not.toHaveAttribute('data-selected-lines');
    });
  });
}
