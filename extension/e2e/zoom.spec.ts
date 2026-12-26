import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

const svg = (size: string, viewBox: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${size} viewBox="${viewBox}"><rect width="100%" height="100%" fill="teal"/></svg>`;
const BIG = svg('width="3000" height="2000"', '0 0 3000 2000');
const SMALL = svg('width="200" height="100"', '0 0 200 100');
const long = (count: number) => Array.from({ length: count }, (_, i) => `문단 ${i + 1}번\n`).join('\n');
const dialog = (page: Page) => page.getByRole('dialog', { name: '크게 본 그림' });
const picture = (page: Page) => page.locator('dialog .mi-picture');
const box = async (page: Page) => (await picture(page).boundingBox())!;

test('이미지를 누르면 크게 띄우고, 닫으면 읽던 자리 그대로다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': `${long(40)}\n![큰 그림](img/big.svg)\n\n${long(40)}`, 'img/big.svg': BIG });
  await page.goto(repo.url('a.md'));
  const image = page.getByRole('img', { name: '큰 그림' });
  await expect(image).toHaveJSProperty('naturalWidth', 3000);
  await image.scrollIntoViewIfNeeded();
  const where = () => page.evaluate(() => [scrollY, document.querySelector('#mi-article')!.getBoundingClientRect().left, location.href]);
  const before = await where();
  const { width: inArticle } = (await image.boundingBox())!;
  const view = page.viewportSize()!;

  await image.click();
  await expect(picture(page)).toBeInViewport({ ratio: 1 });
  const fitted = await box(page);
  expect(fitted.width).toBeGreaterThan(inArticle);
  expect(fitted.width / fitted.height).toBeCloseTo(1.5, 1);
  await page.mouse.wheel(0, 500); // 뒤의 본문은 움직이지 않는다
  await page.waitForTimeout(200);
  expect(await where()).toEqual(before);

  // 누른 곳이 커서 아래에 남은 채 원래 크기가 된다
  const [x, y] = [fitted.x + fitted.width * 0.75, fitted.y + fitted.height * 0.6];
  await page.waitForTimeout(600); // 앞의 클릭과 이어진 두 번 클릭이 되지 않게 한다
  await page.mouse.click(x, y);
  const actual = await box(page);
  expect([actual.width, actual.height]).toEqual([3000, 2000]);
  expect(Math.abs(actual.x + 3000 * 0.75 - x)).toBeLessThan(2);
  expect(Math.abs(actual.y + 2000 * 0.6 - y)).toBeLessThan(2);
  await page.keyboard.press('ArrowDown');
  await expect.poll(async () => (await box(page)).y).toBeLessThan(actual.y);
  await page.waitForTimeout(600);
  await page.mouse.click(view.width / 2, view.height / 2);
  expect((await box(page)).width).toBeCloseTo(fitted.width, 0);

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  expect(await where()).toEqual(before);
  await image.click();
  await page.getByRole('button', { name: '닫기' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await page.waitForTimeout(600);
  await image.click();
  await page.waitForTimeout(600);
  await page.mouse.click(5, 5); // 그림 바깥
  await expect(dialog(page)).toHaveCount(0);
  expect(await where()).toEqual(before);
});

test('작은 이미지는 두 배까지만 키우고, 본문보다 작아지지 않는다', async ({ page, makeRepo }) => {
  const repo = makeRepo({
    'a.md': '![작은](small.svg)\n\n<img src="small.svg" alt="늘린" width="600">\n\n![크기 없음](free.svg)\n',
    'small.svg': SMALL, 'free.svg': svg('', '0 0 40 20'),
  });
  await page.goto(repo.url('a.md'));
  await page.getByRole('img', { name: '작은' }).click();
  expect((await box(page)).width).toBe(400);
  await page.keyboard.press('Escape');
  for (const name of ['늘린', '크기 없음']) {
    const image = page.getByRole('img', { name });
    await expect(image).not.toHaveJSProperty('naturalWidth', 0);
    const { width } = (await image.boundingBox())!;
    await image.click();
    expect((await box(page)).width).toBeGreaterThan(width);
    await page.keyboard.press('Escape');
  }
});

test('이미지를 두 번 눌러도 창에 맞춘 채로 열린다', async ({ page, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '![큰 그림](big.svg)\n', 'big.svg': BIG });
  await page.goto(repo.url('a.md'));
  await page.getByRole('img', { name: '큰 그림' }).dblclick();
  await expect(picture(page)).toBeInViewport({ ratio: 1 });
});

test('링크가 걸린 이미지, 깨진 이미지, 글자를 끌어 선택한 것은 띄우지 않는다', async ({ page, makeRepo }) => {
  const repo = makeRepo({
    'a.md': '글자를 선택합니다\n\n![그냥](small.svg)\n\n![깨짐](none.png)\n\n[![링크](small.svg)](b.md)\n', 'b.md': '# 둘째\n', 'small.svg': SMALL,
  });
  await page.goto(repo.url('a.md'));
  const image = page.getByRole('img', { name: '그냥' });
  await expect(image).toHaveJSProperty('naturalWidth', 200); // 화면이 다 그려진 뒤에 위치를 잰다
  const text = (await page.getByText('글자를 선택합니다').boundingBox())!;
  const target = (await image.boundingBox())!;
  await page.mouse.move(text.x + 2, text.y + text.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x + 100, target.y + 50, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('button', { name: '복사', exact: true })).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
  await page.getByRole('img', { name: '깨짐' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await page.getByText('글자를 선택합니다').dblclick(); // 선택이 남아 있어도 이미지를 누르면 열린다
  await image.click();
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('img', { name: '링크' }).click();
  await expect(page.getByRole('heading', { name: '둘째' })).toBeVisible();
});

test('mermaid 그림은 마우스를 올리면 나오는 버튼으로 크게 띄운다', async ({ page, makeRepo }) => {
  const chain = Array.from({ length: 14 }, (_, i) => `  N${i}[단계 ${i}] --> N${i + 1}[단계 ${i + 1}]`).join('\n');
  const repo = makeRepo({ 'a.md': `글\n\n\`\`\`mermaid\nflowchart LR\n${chain}\n\`\`\`\n\n\`\`\`mermaid\nflowchart LR\n  A[하나]-->B[둘]\n\`\`\`\n` });
  await page.goto(repo.url('a.md'));
  const figures = page.locator('#mi-article .mi-diagram');
  const buttons = page.getByRole('button', { name: '그림 크게 보기' });
  await expect(buttons).toHaveCount(2);
  const [first, second] = [buttons.nth(0), buttons.nth(1)];
  await expect(first).toHaveCSS('opacity', '0');
  await figures.nth(0).hover();
  await expect(first).toHaveCSS('opacity', '1');
  await expect(second).toHaveCSS('opacity', '0');
  const [figure, button] = [(await figures.nth(0).boundingBox())!, (await first.boundingBox())!];
  expect(button.x + button.width).toBeLessThanOrEqual(figure.x + figure.width);
  expect(button.y).toBeGreaterThanOrEqual(figure.y);

  const { width } = (await figures.nth(0).locator('svg').first().boundingBox())!;
  await first.click();
  await expect(picture(page)).toBeInViewport({ ratio: 1 });
  expect((await box(page)).width).toBeGreaterThan(width);
  await expect(picture(page).getByText('단계 14')).toBeVisible();
  const look = (svg: ReturnType<typeof picture>) => svg.evaluate(e => {
    const [shape, text] = [e.querySelector('.node rect')!, e.querySelector('.node :is(text, span)')!].map(part => getComputedStyle(part));
    return [shape!.fill, shape!.stroke, text!.fill, text!.color, text!.fontFamily, text!.fontSize];
  });
  expect(await look(picture(page))).toEqual(await look(figures.nth(0).locator('svg').first()));
  await page.waitForTimeout(600);
  await picture(page).click();
  const natural = await figures.nth(0).locator('svg').first().evaluate((e: SVGSVGElement) => e.viewBox.baseVal.width);
  expect((await box(page)).width).toBeCloseTo(natural, 0);
  await page.keyboard.press('Escape');

  // 키보드로도 열고, 테마를 바꾸거나 문서가 바뀌어도 버튼이 남는다
  await page.getByRole('button', { name: '테마' }).click();
  await second.press('Enter');
  await expect(picture(page).getByText('하나')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(second).toBeFocused();
  repo.write('a.md', '```mermaid\nflowchart LR\n  A[바뀜]-->B\n```\n');
  await expect(buttons).toHaveCount(1, { timeout: 5000 });
  await figures.first().hover();
  await buttons.click();
  await expect(picture(page).getByText('바뀜')).toBeVisible();
});
