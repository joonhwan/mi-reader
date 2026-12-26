import type { Page } from '@playwright/test';
import { rmSync } from 'node:fs';
import { type Repo, expect, test } from './fixtures.ts';

const SRC = '# 결제\n\n## 3.2 재시도 정책\n\n실패하면 3회까지 재시도한다.\n\n다음 문단\n\n## 4.1 저장\n\n로컬 파일에 쓴다.\n';
const REF5 = 'docs/design.md:5 (§3.2 재시도 정책) "3회까지 재시도한다"';
const REF11 = 'docs/design.md:11 (§4.1 저장) "로컬 파일"';
const THREE = '새 줄\n\n';

async function select(page: Page, text: string) {
  await page.evaluate(text => {
    const walker = document.createTreeWalker(document.querySelector('#mi-article')!, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode() as Text | null);) {
      const at = node.data.indexOf(text);
      if (at < 0) continue;
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + text.length);
      getSelection()!.removeAllRanges();
      getSelection()!.addRange(range);
      return;
    }
    throw new Error(text);
  }, text);
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const panel = (page: Page) => page.getByRole('region', { name: '메모' });
const items = (page: Page) => panel(page).getByRole('listitem');
async function addMemo(page: Page, text: string, note: string) {
  await select(page, text);
  await button(page, '메모').click();
  await page.getByRole('textbox', { name: '메모' }).fill(note);
  await button(page, '저장').click();
  await expect(page.getByRole('textbox', { name: '메모' })).toBeHidden();
}
async function open(page: Page, repo: Repo) {
  await page.goto(repo.url('docs/design.md'));
  await expect(page.locator('#mi-article h1')).toBeVisible();
}
let repo: Repo;
test.beforeEach(async ({ page, makeRepo }) => {
  repo = makeRepo({ 'docs/design.md': SRC });
  await open(page, repo);
  await button(page, '메모 0개').click(); // 목록은 처음에 접혀 있다
});

test('한 곳만 바로 복사한다', async ({ page, readClipboard }) => {
  await addMemo(page, '로컬 파일', '확인');
  await select(page, '3회까지 재시도한다');
  await button(page, '복사').click();
  await expect(page.getByRole('status')).toHaveText('복사했습니다');
  expect(await readClipboard()).toBe(REF5);
  await expect(items(page)).toHaveCount(1);
  await expect(button(page, '복사')).toBeHidden();
});

test('모아서 문서 순서로 복사하고, 되돌린다', async ({ page, readClipboard }) => {
  await addMemo(page, '로컬 파일', '권한이 없으면\n어떻게 되나?');
  await addMemo(page, '3회까지 재시도한다', '5회로 늘려 줘');
  await addMemo(page, '다음 문단', '');
  await expect(panel(page)).toContainText('메모 3개');
  await button(page, '모두 복사').click();
  await expect(page.getByRole('status')).toHaveText('메모 3개를 복사했습니다');
  expect(await readClipboard()).toBe([
    REF5, '  → 5회로 늘려 줘', 'docs/design.md:7 (§3.2 재시도 정책) "다음 문단"', REF11, '  → 권한이 없으면', '    어떻게 되나?'].join('\n'));
  await expect(items(page)).toHaveCount(0);
  await expect(button(page, '모두 복사')).toBeHidden();
  await addMemo(page, '실패하면', '그사이 단 메모');
  await button(page, '되돌리기').click();
  await expect(items(page)).toHaveCount(4);
  await expect(items(page).first()).toContainText('그사이 단 메모');
  await expect(button(page, '되돌리기')).toBeHidden();
});

test('새로 고쳐도 남고, 다른 탭에도 나타난다', async ({ page, ext }) => {
  await addMemo(page, '다음 문단', '남아라');
  await page.reload();
  await expect(items(page)).toContainText(['남아라']);
  expect(await page.evaluate(() => CSS.highlights.has('mi-memo'))).toBe(true);
  const other = await ext.newPage();
  await open(other, repo);
  await expect(items(other)).toHaveCount(1);
  await addMemo(other, '로컬 파일', '다른 탭');
  await expect(items(page)).toHaveCount(2);
  await other.close();
});

test('목차가 길어도 메모 개수가 보이고, 누르면 목록을 펼친다', async ({ page, makeRepo }) => {
  await button(page, '메모 0개').click();
  const long = makeRepo({ 'a.md': Array.from({ length: 80 }, (_, i) => `## 제목 ${i}\n\n문단 ${i}번\n`).join('\n') });
  await page.goto(long.url('a.md'));
  await expect(page.locator('#mi-article h2').first()).toBeVisible();
  await addMemo(page, '문단 0번', '첫 메모');
  await expect(button(page, '메모 1개')).toBeInViewport();
  await expect(button(page, '모두 복사')).toBeInViewport();
  await expect(panel(page).getByText('첫 메모')).toBeHidden();
  await button(page, '메모 1개').click();
  await expect(panel(page).getByText('첫 메모')).toBeInViewport();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); // 목차가 따라 내려가도 메모는 그대로다
  const current = page.getByRole('navigation', { name: '목차' }).locator('[aria-current]');
  await expect(current).toHaveText(/제목 7\d/);
  await expect(current).toBeInViewport({ ratio: 1 });
  await expect(panel(page).getByText('첫 메모')).toBeInViewport();
  await page.reload();
  await expect(panel(page).getByText('첫 메모')).toBeVisible(); // 펼친 상태를 기억한다
});

test('표시한 글자나 번호를 눌러 고치고 지운다', async ({ page }) => {
  await addMemo(page, '다음 문단', '처음');
  const editor = page.getByRole('textbox', { name: '메모' });
  await page.getByText('다음 문단', { exact: true }).first().click();
  await expect(editor).toHaveValue('처음');
  await editor.fill('고침');
  await editor.press('Enter');
  await expect(items(page)).toContainText(['고침']);
  await page.locator('main').getByRole('button', { name: '메모 1' }).click();
  await expect(editor).toHaveValue('고침');
  await editor.press('Escape');
  await expect(editor).toBeHidden();
  await items(page).getByRole('button').click();
  await button(page, '삭제').click();
  await expect(items(page)).toHaveCount(0);
});

test('Shift+Enter 는 줄을 바꾼다', async ({ page }) => {
  await select(page, '다음 문단');
  await button(page, '메모').click();
  await page.keyboard.type('첫');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('둘');
  await page.keyboard.press('Enter');
  await expect(items(page)).toContainText([/첫\s+둘/]);
});

test('선택한 사이 줄이 밀리면 새 줄 번호를 복사한다', async ({ page, readClipboard }) => {
  await select(page, '3회까지 재시도한다');
  await expect(button(page, '복사')).toBeVisible();
  repo.write('docs/design.md', THREE + SRC);
  await button(page, '복사').click();
  await expect(page.getByRole('status')).toHaveText('복사했습니다');
  expect(await readClipboard()).toBe(REF5.replace(':5', ':7'));
});

test('선택한 문장이 없어졌으면 복사하지 않는다', async ({ page, readClipboard }) => {
  await select(page, '다음 문단');
  await button(page, '복사').click();
  await expect(page.getByRole('status')).toHaveText('복사했습니다');
  const before = await readClipboard();
  await select(page, '3회까지 재시도한다');
  repo.write('docs/design.md', SRC.replace('3회까지', '5회까지'));
  await button(page, '복사').click();
  await expect(page.getByRole('status')).toHaveText('문서가 바뀌어 위치를 찾지 못했습니다');
  expect(await readClipboard()).toBe(before);
});

test('선택을 바꾸면 이전 선택의 버튼은 바로 사라진다', async ({ page }) => {
  await select(page, '다음 문단');
  await expect(button(page, '복사')).toBeVisible();
  const left = await page.evaluate(async () => {
    getSelection()!.selectAllChildren(document.querySelector('#mi-article h1')!);
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
    return document.querySelectorAll('.mi-popup').length;
  });
  expect(left).toBe(0);
  await expect(button(page, '복사')).toBeVisible();
});

test('메모를 쓰는 사이 줄이 밀려도 맞는 줄에 붙는다', async ({ page, readClipboard }) => {
  await select(page, '3회까지 재시도한다');
  await button(page, '메모').click();
  repo.write('docs/design.md', THREE + SRC);
  await page.waitForTimeout(1500);
  await expect(page.getByText('새 줄')).toBeHidden(); // 쓰는 동안은 다시 그리지 않는다
  await page.keyboard.type('확인');
  await page.keyboard.press('Enter');
  await expect(page.getByText('새 줄')).toBeVisible({ timeout: 3000 });
  await button(page, '모두 복사').click();
  await expect(page.getByRole('status')).toHaveText('메모 1개를 복사했습니다');
  expect(await readClipboard()).toBe(`${REF5.replace(':5', ':7')}\n  → 확인`);
});

test('파일이 비었다가 돌아오면 메모도 제자리로 온다', async ({ page, readClipboard }) => {
  await addMemo(page, '3회까지 재시도한다', '확인');
  repo.write('docs/design.md', '');
  await expect(items(page)).toContainText(['위치를 잃음'], { timeout: 3000 });
  await button(page, '모두 복사').click();
  await expect(page.getByRole('status')).toBeVisible();
  expect(await readClipboard()).toBe('docs/design.md (위치를 잃음, 전에는 5번째 줄) "3회까지 재시도한다"\n  → 확인');
  await button(page, '되돌리기').click();
  repo.write('docs/design.md', SRC);
  await expect(items(page)).not.toContainText(['위치를 잃음'], { timeout: 3000 });
  await expect(items(page)).toHaveCount(1);
});

test('클립보드에 쓰지 못하면 목록을 지킨다', async ({ page }) => {
  await addMemo(page, '다음 문단', '남아라');
  // content script 는 페이지와 다른 영역에서 돌므로 그 영역에 직접 들어가 실패하게 만든다.
  const cdp = await page.context().newCDPSession(page);
  const worlds: { id: number; name: string }[] = [];
  cdp.on('Runtime.executionContextCreated', event => worlds.push(event.context));
  await cdp.send('Runtime.enable');
  await cdp.send('Runtime.evaluate', {
    contextId: worlds.find(world => world.name === 'mi-reader')!.id,
    expression: 'navigator.clipboard.writeText = () => Promise.reject(new Error("막힘"))',
  });
  await button(page, '모두 복사').click();
  await expect(page.getByRole('status')).toHaveText('복사하지 못했습니다');
  await expect(items(page)).toHaveCount(1);
});

test('저장소가 아니면 절대 경로를 복사한다', async ({ page, makeRepo, readClipboard }) => {
  const plain = makeRepo({ 'a.md': '가나다\n' }, { git: false });
  await page.goto(plain.url('a.md'));
  await expect(page.locator('#mi-article')).toContainText('가나다');
  await select(page, '가나다');
  await button(page, '복사').click();
  await expect(page.getByRole('status')).toHaveText('복사했습니다');
  expect(await readClipboard()).toBe(`${plain.path('a.md').replaceAll('\\', '/')}:1 "가나다"`);
});

const editor = (page: Page) => page.getByRole('textbox', { name: '메모' });
test('메모를 쓰다가 본문의 글자를 선택해도 쓰던 글이 남는다', async ({ page }) => {
  await select(page, '3회까지 재시도한다');
  await button(page, '메모').click();
  await page.keyboard.type('쓰던 글');
  await page.getByText('로컬 파일에 쓴다.').dblclick();
  await page.waitForTimeout(300);
  await expect(editor(page)).toHaveValue('쓰던 글');
  await button(page, '저장').click();
  await expect(items(page)).toContainText(['쓰던 글']);
  await page.evaluate(() => getSelection()!.removeAllRanges());
  repo.write('docs/design.md', THREE + SRC);
  await expect(page.getByText('새 줄')).toBeVisible({ timeout: 3000 });
  expect(await page.evaluate(() => CSS.highlights.has('mi-pending'))).toBe(false);
});

test('메모를 쓰다가 다른 메모를 열거나 모두 복사하면 쓰던 글을 저장한다', async ({ page, readClipboard }) => {
  await addMemo(page, '다음 문단', '처음');
  await select(page, '3회까지 재시도한다');
  await button(page, '메모').click();
  await page.keyboard.type('쓰던 글');
  await items(page).getByRole('button').click();
  await expect(editor(page)).toHaveValue('처음');
  await expect(items(page)).toHaveCount(2);
  await editor(page).fill('고침');
  await button(page, '모두 복사').click();
  await expect(page.getByRole('status')).toHaveText('메모 2개를 복사했습니다');
  expect(await readClipboard()).toBe(`${REF5}\n  → 쓰던 글\ndocs/design.md:7 (§3.2 재시도 정책) "다음 문단"\n  → 고침`);
  await expect(items(page)).toHaveCount(0);
  await expect(editor(page)).toBeHidden();
});

test('파일을 읽지 못해도 메모를 저장하고 모두 복사한다', async ({ page, readClipboard }) => {
  await select(page, '3회까지 재시도한다');
  await button(page, '메모').click();
  await page.keyboard.type('확인');
  rmSync(repo.path('docs/design.md'));
  await page.keyboard.press('Enter');
  await expect(items(page)).toContainText(['확인']);
  await button(page, '모두 복사').click();
  await expect(items(page)).toHaveCount(0);
  expect(await readClipboard()).toBe(`${REF5}\n  → 확인`);
});

test('모두 복사를 거듭 눌러도 복사한 것과 되돌리기를 지킨다', async ({ page, readClipboard }) => {
  await addMemo(page, '3회까지 재시도한다', '확인');
  const copyAll = await button(page, '모두 복사').elementHandle();
  await copyAll!.evaluate((e: HTMLElement) => { e.click(); e.click(); });
  await expect(items(page)).toHaveCount(0);
  await copyAll!.evaluate((e: HTMLElement) => e.click()); // 목록이 비워진 뒤에 닿은 클릭
  await page.waitForTimeout(300);
  expect(await readClipboard()).toBe(`${REF5}\n  → 확인`);
  await button(page, '되돌리기').click();
  await expect(items(page)).toHaveCount(1);
});

test('화면보다 긴 글을 선택해도 버튼이 화면 안에 뜬다', async ({ page, makeRepo }) => {
  const long = makeRepo({ 'a.md': Array.from({ length: 200 }, (_, i) => `문단 ${i}`).join('\n\n') });
  await page.goto(long.url('a.md'));
  await page.locator('#mi-article').click();
  await page.keyboard.press('Control+A');
  await expect(button(page, '복사')).toBeInViewport();
});

test('큰 문서에서 선택해도 화면이 멈추지 않는다', async ({ page, makeRepo }) => {
  const big = makeRepo({ 'a.md': Array.from({ length: 6000 }, (_, i) => `문단 ${i} **굵게** 끝`).join('\n\n') });
  await page.goto(big.url('a.md'));
  await expect(page.locator('#mi-article p').first()).toBeVisible();
  // 선택할 때마다 화면이 멈춘 가장 긴 시간. 다른 일로 느려질 수 있으므로 여러 번 가운데 가장 짧은 것을 본다.
  const blocked = await page.evaluate(async () => {
    const paragraphs = document.querySelectorAll('#mi-article p');
    const times: number[] = [];
    for (const nth of [5, 1500, 3000, 4500, 5990]) {
      let [longest, last, done] = [0, performance.now(), false];
      const tick = () => {
        longest = Math.max(longest, performance.now() - last);
        last = performance.now();
        if (!done) setTimeout(tick);
      };
      tick();
      getSelection()!.selectAllChildren(paragraphs[nth]!);
      await new Promise(resolve => setTimeout(resolve, 400));
      done = true;
      times.push(longest);
    }
    return Math.min(...times);
  });
  expect(blocked).toBeLessThan(150);
});

test('목록에서 잘린 인용문에 마우스를 올리면 전체를 띄운다', async ({ page }) => {
  const long = `길게 ${'인용할 글 '.repeat(20)}끝`;
  repo.write('docs/design.md', `${SRC}\n${long}\n`);
  await expect(page.locator('#mi-article')).toContainText(long, { timeout: 3000 });
  await addMemo(page, long, '긴 것');
  await addMemo(page, '로컬 파일', '짧은 것');
  const quotes = items(page).locator('q');
  await quotes.filter({ hasText: '길게' }).hover();
  await expect(quotes.filter({ hasText: '길게' })).toHaveAttribute('title', long);
  await quotes.filter({ hasText: '로컬 파일' }).hover();
  await expect(quotes.filter({ hasText: '로컬 파일' })).not.toHaveAttribute('title');
});
