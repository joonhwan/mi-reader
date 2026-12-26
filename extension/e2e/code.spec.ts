import type { Page } from '@playwright/test';
import { type Repo, expect, test } from './fixtures.ts';

const tree = (page: Page) => page.getByRole('navigation', { name: '폴더 탐색기' });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const article = (page: Page) => page.locator('#mi-article');
const TS = Array.from({ length: 300 }, (_, i) => `const v${i + 1} = "값 ${i + 1}"; // 설명`).join('\r\n') + '\r\n';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const FILES = {
  'README.md': '# 읽어 보기\n\n[코드](src/main.ts#L200)\n', 'src/main.ts': TS, 'src/plan.md': '# 계획\n', 'src/logo.png': PNG,
  'src/app.csproj': '<?xml version="1.0"?>\n<Project/>\n', 'src/data.zip': 'PK', 'src/page.html': '<!doctype html><title>쪽</title><p>본문</p>',
};
let repo: Repo;
test.beforeEach(({ makeRepo }) => { repo = makeRepo(FILES); });

async function drag(page: Page, line: number, from: string, to: string) {
  const box = await page.evaluate(([line, from, to]) => {
    const row = document.querySelector(`[data-l="${line}"]`)!;
    row.scrollIntoView({ block: 'center' });
    const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    const spot = (word: string, end: boolean) => {
      walker.currentNode = row;
      for (let node; (node = walker.nextNode() as Text | null);) {
        const at = node.data.indexOf(word);
        if (at < 0) continue;
        const range = document.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + word.length);
        const r = range.getBoundingClientRect();
        return { x: end ? r.right : r.left, y: (r.top + r.bottom) / 2 };
      }
      throw new Error(word);
    };
    return [spot(from, false), spot(to, true)] as const;
  }, [line, from, to] as const);
  await page.mouse.move(box[0].x, box[0].y);
  await page.mouse.down();
  await page.mouse.move(box[1].x, box[1].y, { steps: 4 });
  await page.mouse.up();
}

test('탐색기에서 코드를 열고 문서만 남긴다', async ({ page, ext }) => {
  await page.goto(repo.url('src/plan.md'));
  const names = tree(page).locator('li li > *').filter({ visible: true });
  await expect(names).toHaveText(['app.csproj', 'data.zip', 'logo.png', 'main.ts', 'page.html', 'plan.md']);
  await expect(tree(page).getByRole('link', { name: 'data.zip' })).toHaveCount(0);
  await tree(page).getByRole('link', { name: 'main.ts' }).click();
  await expect(page).toHaveURL(repo.url('src/main.ts'));
  await expect(article(page).locator('[data-l]')).toHaveCount(300);
  await expect(article(page).locator('.hljs-keyword').first()).toHaveText('const');
  await expect(page).toHaveTitle('main.ts');
  await button(page, '문서만').click();
  await expect(names).toHaveText(['main.ts', 'page.html', 'plan.md']); // 지금 파일은 남는다
  await expect(tree(page).locator('[aria-current]')).toHaveText('main.ts');
  const saved = await ext.serviceWorkers()[0]!.evaluate(() => chrome.storage.local.get('ui'));
  expect(saved).toEqual({ ui: { allFiles: false } }); // 바꾸지 않은 값은 저장하지 않는다
  await page.goto(repo.url('src/plan.md'));
  await expect(names).toHaveText(['page.html', 'plan.md']); // 고른 것을 기억한다
  await button(page, '모든 파일').click();
  await expect(names).toHaveCount(6);
});

test('이미지와 XML 은 새 탭에서 그대로 연다', async ({ page, ext }) => {
  await page.goto(repo.url('src/plan.md'));
  for (const [name, type] of [['logo.png', 'image/png'], ['app.csproj', 'application/xml']] as const) {
    const [opened] = await Promise.all([ext.waitForEvent('page'), tree(page).getByRole('link', { name }).click()]);
    await expect(opened).toHaveURL(repo.url(`src/${name}`));
    expect(await opened.evaluate(() => document.contentType)).toBe(type);
    await expect(opened.locator('.mi-explorer')).toHaveCount(0);
    await opened.close();
  }
});

test('선택해서 참조를 복사하고 메모를 단다', async ({ page, readClipboard }) => {
  await page.goto(repo.url('src/main.ts'));
  await expect(article(page)).toBeVisible();
  await drag(page, 150, 'v150', '값 150');
  await button(page, '복사').click();
  await expect(page.getByRole('status')).toHaveText('복사했습니다');
  expect(await readClipboard()).toBe('src/main.ts:150 "v150 = "값 150"');
  await drag(page, 20, 'v20', '값 20');
  await button(page, '메모').click();
  await page.getByRole('textbox', { name: '메모' }).fill('왜?');
  await button(page, '저장').click();
  await page.reload();
  await expect(button(page, '메모 1개')).toBeVisible();
  repo.write('src/main.ts', `// 새 줄\n${TS}`);
  await expect(article(page).locator('[data-l="1"]')).toHaveText('// 새 줄', { timeout: 3000 });
  await button(page, '모두 복사').click();
  await expect.poll(readClipboard).toBe('src/main.ts:21 "v20 = "값 20"\n  → 왜?');
});

test('줄 번호는 복사되는 글자에 섞이지 않는다', async ({ page }) => {
  await page.goto(repo.url('src/main.ts'));
  await expect(article(page)).toBeVisible();
  expect(await article(page).locator('[data-l="7"]').evaluate(e => getComputedStyle(e, '::before').content)).toContain('"7"');
  const text = await page.evaluate(() => {
    getSelection()!.setBaseAndExtent(document.querySelector('[data-l="7"]')!, 0, document.querySelector('[data-l="9"]')!, 0);
    return getSelection()!.toString();
  });
  expect(text.trim()).toBe('const v7 = "값 7"; // 설명\nconst v8 = "값 8"; // 설명');
});

test('주소와 본문 링크의 #L 로 그 줄에 간다', async ({ page }) => {
  await page.goto(repo.url('README.md'));
  await article(page).getByRole('link', { name: '코드' }).click();
  await expect(article(page).locator('[data-l="200"]')).toBeInViewport();
  await expect(article(page).locator('[data-l="1"]')).not.toBeInViewport();
});

test('긴 줄은 접지 않고, 가로로 스크롤해도 양쪽 패널은 제자리다', async ({ page }) => {
  repo.write('src/long.js', `const a = "${'가나다 '.repeat(400)}끝";\nconst b = 1;\n`);
  await page.goto(repo.url('src/long.js'));
  const rows = article(page).locator('[data-l]');
  await expect(rows).toHaveCount(2);
  expect(await rows.first().evaluate(e => e.getClientRects().length)).toBe(1);
  await page.evaluate(() => scrollTo(3000, 0));
  expect(await page.evaluate(() => scrollX)).toBe(3000);
  const { width } = page.viewportSize()!;
  expect((await page.locator('.mi-explorer').boundingBox())!.x).toBe(0);
  const side = (await page.locator('.mi-side').boundingBox())!;
  expect(side.x + side.width).toBeGreaterThan(width - 20);
  expect(side.x + side.width).toBeLessThanOrEqual(width);
});

test('CP949, 빈 파일, 확장자 없는 파일, JSON 도 연다', async ({ page }) => {
  repo.write('src/old.c', Buffer.concat([Buffer.from('// '), Buffer.from([0xb0, 0xa1]), Buffer.from('\n')]));
  repo.write('src/empty.txt', '');
  repo.write('src/Dockerfile', 'FROM scratch\n');
  repo.write('src/a.json', '{"a":1}\n');
  for (const [name, text] of [['old.c', '// 가'], ['empty.txt', ''], ['Dockerfile', 'FROM scratch'], ['a.json', '{"a":1}']] as const) {
    await page.goto(repo.url(`src/${name}`));
    await expect(article(page), name).toHaveText(text);
    await expect(tree(page).locator('[aria-current]')).toHaveText(name);
    await expect(page.locator('body > pre')).toHaveCount(0);
  }
});

test('큰 파일, html, 폴더에는 끼어들지 않는다', async ({ page }) => {
  repo.write('src/big.log', `${'x'.repeat(99)}\n`.repeat(10_500));
  repo.write('src/fits.log', `${'x'.repeat(99)}\n`.repeat(100));
  await page.goto(repo.url('src/big.log'));
  await expect(page.locator('body > pre')).toBeVisible();
  for (const path of ['src/page.html', 'src/']) {
    await page.goto(repo.url(path));
    await expect(page.locator('body')).toBeVisible();
  }
  await page.waitForTimeout(500); // 늦게라도 바뀌지 않는지 본다
  await expect(page.locator('.mi-explorer')).toHaveCount(0);
  await page.goto(repo.url('src/fits.log'));
  await expect(article(page).locator('[data-l]')).toHaveCount(100);
});

test('좁은 창에서 패널은 자리를 차지하지 않고, 버튼은 첫 줄을 가리지 않는다', async ({ page }) => {
  repo.write('src/long.js', `const a = "${'가나다 '.repeat(400)}끝";\nconst b = 1;\n`);
  await page.setViewportSize({ width: 480, height: 600 });
  await page.goto(repo.url('src/long.js'));
  const first = article(page).locator('[data-l="1"]');
  await expect(first).toBeVisible();
  expect((await page.locator('main').boundingBox())!.x).toBe(0);
  const open = button(page, '탐색기 펼치기');
  const at = (await open.boundingBox())!;
  expect((await first.boundingBox())!.y).toBeGreaterThan(at.y + at.height);
  await page.evaluate(() => scrollTo(2000, 0));
  for (const name of ['탐색기 펼치기', '목차 펼치기']) await expect(button(page, name)).toBeInViewport({ ratio: 1 });
  await open.click();
  await expect(tree(page)).toBeInViewport();
  expect((await page.locator('.mi-explorer').boundingBox())!.x).toBe(0);
  expect((await page.locator('main').boundingBox())!.x).toBe(-2000);
});
