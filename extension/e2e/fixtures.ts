import { type BrowserContext, type Page, chromium, test as base } from '@playwright/test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export { expect } from '@playwright/test';

export type Repo = {
  dir: string;
  path(rel: string): string;
  url(rel: string): string;
  write(rel: string, data: string | Buffer): void;
};
type Files = Record<string, string | Buffer>;
type Fixtures = {
  page: Page;
  /** 빈 .git 폴더가 든 임시 저장소. git: false 면 .git 을 만들지 않는다. */
  makeRepo(files: Files, opts?: { git?: boolean }): Repo;
  readClipboard(): Promise<string>;
};

export const test = base.extend<Fixtures, { ext: BrowserContext }>({
  ext: [async ({}, use) => {
    const profile = mkdtempSync(join(tmpdir(), 'mi-profile-'));
    const dist = resolve('dist');
    const context = await chromium.launchPersistentContext(profile, {
      channel: 'chromium', locale: 'ko-KR', args: ['--lang=ko', `--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
    });
    await use(context);
    await context.close();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }, { scope: 'worker' }],
  page: async ({ ext }, use) => {
    const [worker = await ext.waitForEvent('serviceworker')] = ext.serviceWorkers();
    await worker.evaluate(() => chrome.storage.local.clear());
    const page = await ext.newPage();
    await use(page);
    await page.close();
  },
  makeRepo: async ({}, use) => {
    const dirs: string[] = [];
    await use((files, { git = true } = {}) => {
      const dir = mkdtempSync(join(tmpdir(), 'mi-repo-'));
      dirs.push(dir);
      const path = (rel: string) => join(dir, rel);
      const write = (rel: string, data: string | Buffer) => {
        mkdirSync(dirname(path(rel)), { recursive: true });
        writeFileSync(path(rel), data);
      };
      if (git) mkdirSync(path('.git'));
      for (const [rel, data] of Object.entries(files)) write(rel, data);
      return { dir, path, write, url: rel => pathToFileURL(path(rel)).href };
    });
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  },
  readClipboard: async ({ ext }, use) => {
    await use(async () => {
      const page = await ext.newPage();
      await page.setContent('<textarea></textarea>');
      await page.focus('textarea');
      await page.keyboard.press('Control+V');
      const text = await page.inputValue('textarea');
      await page.close();
      return text;
    });
  },
});
