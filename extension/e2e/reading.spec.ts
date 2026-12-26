import { rmSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

const long = (count: number) => Array.from({ length: count }, (_, i) => `문단 ${i + 1}번\n`).join('\n');
const scrollY = (page: Page) => page.evaluate(() => scrollY);
const theme = (page: Page) => page.locator('html').getAttribute('data-theme');

test('#L 로 그 줄에 간다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': long(400) }); // 문단 n 은 2n-1 번째 줄
  await page.goto(`${repo.url('a.md')}#L301`);
  await expect(page.getByText('문단 151번', { exact: true })).toBeInViewport();
  expect(await page.evaluate(() => CSS.highlights.has('mi-target'))).toBe(true);
  await page.evaluate(() => { location.hash = '#L100'; }); // 빈 줄
  await expect(page.getByText('문단 51번', { exact: true })).toBeInViewport();
  await page.evaluate(() => { location.hash = '#L9999'; });
  await expect(page.getByText('문단 400번', { exact: true })).toBeInViewport();
});

test('목차', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': `# 하나\n\n${long(60)}\n## Title\n\n${long(60)}\n## 셋\n\n${long(60)}` });
  await page.goto(repo.url('a.md'));
  await expect(page).toHaveTitle('하나');
  const toc = page.getByRole('navigation', { name: '목차' });
  await expect(toc.getByRole('link')).toHaveText(['하나', 'Title', '셋']);
  await toc.getByRole('link', { name: 'Title' }).click();
  await expect(page.locator('#mi-article h2').first()).toBeInViewport();
  await expect(toc.locator('[aria-current]')).toHaveText('Title');
  await page.evaluate(() => scrollTo(0, 0));
  await expect(toc.locator('[aria-current]')).toHaveText('하나');
  await toc.getByRole('link', { name: 'Title' }).click(); // 같은 주소를 다시 눌러도 간다
  await expect(page.locator('#mi-article h2').first()).toBeInViewport();
});

test('다른 md 의 제목으로 가는 링크', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '[다음](docs/b.md#둘째-제목)\n', 'docs/b.md': `${long(100)}\n# 둘째 제목\n\n${long(100)}` });
  await page.goto(repo.url('a.md'));
  await page.getByRole('link', { name: '다음' }).click();
  await expect(page.getByRole('heading', { name: '둘째 제목' })).toBeInViewport();
});

test('mermaid', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '```mermaid\nflowchart LR\n  A[시작]-->B\n```\n\n```mermaid\n엉터리 ->\n```\n\n끝\n' });
  await page.goto(repo.url('a.md'));
  await expect(page.locator('#mi-article svg').getByText('시작')).toBeVisible();
  await expect(page.locator('#mi-article pre.mi-mermaid')).toHaveText('엉터리 ->');
  await expect(page.getByText('그림을 그리지 못했습니다')).toBeVisible();
  await expect(page.getByText('끝', { exact: true })).toBeVisible();
  await page.locator('#mi-article svg').getByText('시작').dblclick();
  await expect(page.locator('#mi-article')).toHaveAttribute('data-selected-lines', '1-4');
});

test('파일이 바뀌면 스크롤을 지키며 다시 그린다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': long(200) });
  await page.goto(repo.url('a.md'));
  await expect(page.getByText('문단 1번', { exact: true })).toBeVisible();
  await page.evaluate(() => scrollTo(0, 1500));
  repo.write('a.md', `${long(200)}\n새 문단\n`);
  await expect(page.getByText('새 문단')).toBeAttached({ timeout: 3000 });
  expect(await scrollY(page)).toBe(1500);
});

test('선택한 동안은 다시 그리지 않는다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '처음글자\n' });
  await page.goto(repo.url('a.md'));
  await page.getByText('처음글자').dblclick();
  repo.write('a.md', '바뀐글자\n');
  await page.waitForTimeout(2200);
  await expect(page.getByText('처음글자')).toBeVisible();
  await page.evaluate(() => getSelection()!.removeAllRanges());
  await expect(page.getByText('바뀐글자')).toBeVisible({ timeout: 3000 });
});

test('파일이 없어지면 알리고, 돌아오면 이어 간다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '내용\n' });
  await page.goto(repo.url('a.md'));
  await expect(page.locator('#mi-article')).toContainText('내용');
  rmSync(repo.path('a.md'));
  const notice = page.getByText('파일을 찾을 수 없습니다');
  await expect(notice).toBeVisible({ timeout: 3000 });
  await expect(page.locator('#mi-article')).toContainText('내용');
  repo.write('a.md', '돌아온 내용\n');
  await expect(page.locator('#mi-article')).toContainText('돌아온 내용', { timeout: 3000 });
  await expect(notice).toBeHidden();
});

test('접은 패널을 기억한다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '# 가\n' });
  await page.goto(repo.url('a.md'));
  const toc = page.getByRole('navigation', { name: '목차' });
  await expect(toc).toBeVisible();
  await page.getByRole('button', { name: '목차 접기' }).click();
  await expect(toc).toBeHidden();
  await page.reload();
  await expect(page.locator('#mi-article h1')).toBeVisible();
  await expect(toc).toBeHidden();
  await page.getByRole('button', { name: '목차 펼치기' }).click();
  await expect(toc).toBeVisible();
});

test('테마는 시스템을 따르고, 고르면 그대로 남는다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '```mermaid\nflowchart LR\n  A-->B\n```\n' });
  const fill = () => page.locator('#mi-article svg .node rect').first().evaluate(e => getComputedStyle(e).fill);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(repo.url('a.md'));
  await expect(page.locator('#mi-article svg')).toBeVisible();
  expect(await theme(page)).toBe('light');
  const lightFill = await fill();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect.poll(fill).not.toBe(lightFill);

  const button = page.getByRole('button', { name: '테마' });
  await expect(button).toHaveAccessibleName('테마: 시스템');
  await button.click();
  await expect(button).toHaveAccessibleName('테마: 밝게');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await button.click();
  await expect(button).toHaveAccessibleName('테마: 어둡게');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.reload();
  await expect(button).toHaveAccessibleName('테마: 어둡게');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await button.click();
  await expect(button).toHaveAccessibleName('테마: 시스템');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('강조색을 고르면 바로 바뀌고 그대로 남는다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '# 가\n\n나\n' });
  await page.goto(repo.url('a.md'));
  const target = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--target'));
  const dialog = page.getByRole('dialog', { name: '설정' });
  await expect(dialog).toBeHidden();
  const before = await target();
  await page.getByRole('button', { name: '설정' }).click();
  await expect(dialog).toBeInViewport({ ratio: 1 });
  const [opened, button] = await Promise.all([dialog.boundingBox(), page.getByRole('button', { name: '설정' }).boundingBox()]);
  expect(opened!.y).toBeGreaterThan(button!.y + button!.height);
  await expect(dialog.getByRole('radio', { name: '초록' })).toBeChecked();
  await dialog.getByText('분홍').click();
  const pink = await target();
  expect(pink).not.toBe(before);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(page.locator('#mi-article h1')).toBeVisible();
  expect(await target()).toBe(pink);
});

test('탐색기를 접어도 로고와 버튼은 남는다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '# 가\n' });
  await page.goto(repo.url('a.md'));
  await expect(page.getByRole('img', { name: 'mi-reader' })).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: '탐색기 접기' }).click();
  await expect(page.locator('.mi-brand .mi-icon')).toBeInViewport({ ratio: 1 });
  for (const name of ['테마', '설정', '도움말']) await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
});

test('본문 글자 크기를 바꾸면 읽던 자리를 지키고, 그대로 남는다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': long(200) });
  await page.goto(repo.url('a.md'));
  const article = page.locator('#mi-article');
  await expect(article).toContainText('문단 200번');
  const size = () => article.evaluate(e => getComputedStyle(e).fontSize);
  const paragraph = page.getByText('문단 120번', { exact: true });
  const top = async () => (await paragraph.boundingBox())!.y;
  expect(await size()).toBe('16px');
  await paragraph.evaluate(e => scrollTo(0, window.scrollY + e.getBoundingClientRect().top - 5));
  await page.getByRole('button', { name: '설정' }).click();
  const slider = page.getByRole('slider', { name: '본문 글자 크기' });
  await slider.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog', { name: '설정' })).toContainText('150%');
  expect(await size()).toBe('24px');
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect(Math.abs((await top()) - 5)).toBeLessThan(15);
  await page.reload();
  await expect(article).toContainText('문단 200번');
  expect(await size()).toBe('24px');
});

test('경계를 끌어 패널 너비를 바꾸면 읽던 자리를 지키고, 그대로 남는다', async ({ page, makeRepo }) => {
  const words = '줄이 바뀌도록 길게 쓴 글입니다. '.repeat(12);
  const repo = makeRepo({ 'a.md': Array.from({ length: 100 }, (_, i) => `문단 ${i + 1}번 ${words}\n`).join('\n') });
  await page.goto(repo.url('a.md'));
  await expect(page.locator('#mi-article')).toContainText('문단 100번');
  const width = async (panel: string) => Math.round((await page.locator(panel).boundingBox())!.width);
  const left = page.getByRole('separator', { name: '탐색기 너비' });
  const right = page.getByRole('separator', { name: '목차 너비' });
  const drag = async (grip: typeof left, dx: number) => {
    const box = (await grip.boundingBox())!;
    await page.mouse.move(box.x + 4, 300);
    await page.mouse.down();
    await page.mouse.move(box.x + 4 + dx, 300, { steps: 10 });
    await page.mouse.up();
  };
  const paragraph = page.getByText(/^문단 60번/);
  await paragraph.evaluate(e => scrollTo(0, window.scrollY + e.getBoundingClientRect().top - 5));
  await drag(left, 130);
  await drag(right, -80);
  expect([await width('.mi-explorer'), await width('.mi-side')]).toEqual([400, 350]);
  expect(Math.abs((await paragraph.boundingBox())!.y - 5)).toBeLessThan(15);
  await expect(left).toHaveAttribute('aria-valuenow', '400');

  await page.reload();
  await expect(page.locator('#mi-article')).toContainText('문단 100번');
  expect([await width('.mi-explorer'), await width('.mi-side')]).toEqual([400, 350]);
  await drag(left, 900); // 본문이 사라질 만큼 넓어지지 않는다
  expect(await width('.mi-explorer')).toBe(await page.evaluate(() => Math.round(innerWidth * 0.4)));
  await drag(left, -900);
  expect(await width('.mi-explorer')).toBe(180);
  for (const name of ['테마', '설정', '도움말', '탐색기 접기']) {
    const button = (await page.getByRole('button', { name }).boundingBox())!;
    expect(button.x + button.width).toBeLessThanOrEqual(180);
  }
  await left.press('ArrowRight');
  expect(await width('.mi-explorer')).toBe(200);
  await right.dblclick();
  expect(await width('.mi-side')).toBe(270);
  await page.getByRole('button', { name: '목차 접기' }).click();
  expect(await width('.mi-side')).toBe(42);
  await expect(right).toBeHidden();
});

test('잘린 글자에 마우스를 올리면 전체를 띄운다', async ({ page, makeRepo }) => {
  const title = '아주 길어서 목차의 너비 안에 다 들어가지 못하는 제목입니다 정말로 깁니다';
  const name = '아주-길어서-탐색기의-너비-안에-다-들어가지-못하는-파일.md';
  const repo = makeRepo({ 'a.md': `# 가\n\n## ${title}\n`, [name]: '# 나\n' });
  await page.goto(repo.url('a.md'));
  const toc = page.getByRole('navigation', { name: '목차' });
  const tree = page.getByRole('navigation', { name: '폴더 탐색기' });
  for (const [link, full] of [[toc.getByRole('link', { name: title }), title], [tree.getByRole('link', { name }), name]] as const) {
    await link.hover();
    await expect(link).toHaveAttribute('title', full);
  }
  for (const link of [toc.getByRole('link', { name: '가', exact: true }), tree.getByRole('link', { name: 'a.md' })]) {
    await link.hover();
    await expect(link).not.toHaveAttribute('title');
  }
});

test('본문 좌우 여백을 고르면 읽던 자리를 지키고, 그대로 남는다', async ({ page, makeRepo }) => {
  const words = '줄이 바뀌도록 길게 쓴 글입니다. '.repeat(12);
  const repo = makeRepo({ 'a.md': Array.from({ length: 100 }, (_, i) => `문단 ${i + 1}번 ${words}\n`).join('\n') });
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto(repo.url('a.md'));
  const article = page.locator('#mi-article');
  await expect(article).toContainText('문단 100번');
  const width = async (selector: string) => (await page.locator(selector).boundingBox())!.width;
  expect(await width('#mi-article')).toBe(956); // 글 860px 과 안쪽 여백 48px 둘
  const paragraph = page.getByText(/^문단 60번/);
  await paragraph.evaluate(e => scrollTo(0, window.scrollY + e.getBoundingClientRect().top - 5));
  await page.getByRole('button', { name: '설정' }).click();
  const dialog = page.getByRole('dialog', { name: '설정' });
  await expect(dialog.getByRole('radio', { name: '보통' })).toBeChecked();
  for (const [name, expected] of [['넓게', 768], ['좁게', 1152], ['최소', await width('main')]] as const) {
    await dialog.getByText(name, { exact: true }).click();
    expect(await width('#mi-article')).toBe(expected);
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    expect(Math.abs((await paragraph.boundingBox())!.y - 5)).toBeLessThan(15);
  }
  await page.reload();
  await expect(article).toContainText('문단 100번');
  expect(await width('#mi-article')).toBe(await width('main'));
  await page.setViewportSize(size); // 창이 좁아져도 본문이 넘치지 않는다
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('창이 좁으면 패널을 접고, 펴면 본문 위에 겹친다', async ({ page, makeRepo }) => {
  const size = page.viewportSize()!;
  const repo = makeRepo({ 'a.md': `# 하나\n\n${long(60)}\n## 둘\n\n${long(60)}`, 'b.md': '# 나\n' });
  await page.goto(repo.url('a.md'));
  const toc = page.getByRole('navigation', { name: '목차' });
  const tree = page.getByRole('navigation', { name: '폴더 탐색기' });
  const main = async () => (await page.locator('main').boundingBox())!;
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await expect(toc).toBeVisible();

  await page.setViewportSize({ width: 900, height: 700 });
  await expect(toc).toBeHidden();
  await expect(tree).toBeVisible();
  expect((await main()).width).toBe(900 - 270); // 접힌 목차는 자리를 차지하지 않는다

  await page.setViewportSize({ width: 420, height: 700 });
  await expect(tree).toBeHidden();
  const before = await main();
  expect(before.width).toBe(420);
  await page.getByRole('button', { name: '목차 펼치기' }).click();
  await expect(toc).toBeVisible();
  expect(await main()).toEqual(before);
  expect(await fits()).toBe(true);
  await toc.getByRole('link', { name: '둘' }).click();
  await expect(page.getByRole('heading', { name: '둘' })).toBeInViewport();
  await expect(toc).toBeHidden();
  await page.getByRole('button', { name: '탐색기 펼치기' }).click();
  await expect(tree.getByRole('link', { name: 'b.md' })).toBeInViewport({ ratio: 1 });
  expect((await main()).width).toBe(before.width);
  await page.getByRole('button', { name: '설정' }).click();
  await expect(page.getByRole('dialog', { name: '설정' })).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await page.mouse.click(370, 500); // 본문
  await expect(tree).toBeHidden();
  expect(await fits()).toBe(true);

  const open = page.getByRole('button', { name: '목차 펼치기' });
  await page.evaluate(() => scrollTo(0, 0));
  await expect(open).toBeInViewport({ ratio: 1 });
  const button = (await open.boundingBox())!;
  expect((await page.getByRole('heading', { name: '하나' }).boundingBox())!.y).toBeGreaterThan(button.y + button.height);
  await page.mouse.move(200, 400);
  await page.mouse.wheel(0, 400); // 아래로 읽으면 숨고, 조금 올리면 나온다
  await expect(open).not.toBeInViewport();
  await page.mouse.wheel(0, -60);
  await expect(open).toBeInViewport({ ratio: 1 });

  await page.setViewportSize(size); // 좁은 창에서 접힌 것은 기억하지 않는다
  await expect(toc).toBeVisible();
  await expect(tree).toBeVisible();
  await page.reload();
  await expect(toc).toBeVisible();
  await expect(tree).toBeVisible();
});
