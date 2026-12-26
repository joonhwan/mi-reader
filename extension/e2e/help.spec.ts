import { expect, test } from './fixtures.ts';

test('도움말을 새 탭에서 연다', async ({ page, ext, makeRepo }) => {
  const repo = makeRepo({ 'a.md': '# 가\n' });
  await page.goto(repo.url('a.md'));
  const opened = ext.waitForEvent('page');
  await page.getByRole('button', { name: '도움말' }).click();
  const help = await opened;
  await expect(help).toHaveTitle('mi-reader 도움말');
  await expect(help.getByRole('heading', { name: 'mi-reader 도움말', level: 1 })).toBeVisible();
  const toc = help.getByRole('navigation', { name: '목차' });
  await toc.getByRole('link', { name: /Claude Code/ }).first().click();
  await expect(help.getByRole('heading', { name: /Claude Code/ }).first()).toBeInViewport();
  await expect(help.locator('#mi-article')).toContainText('.claude/rules/file-paths.md');
  await help.emulateMedia({ colorScheme: 'dark' });
  await expect(help.locator('html')).toHaveAttribute('data-theme', 'dark');
  await help.close();
});
