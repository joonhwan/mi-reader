/**
 * 실제 문서로 줄 번호를 확인한다. `MI_CORPUS=<폴더> npm run corpus`. `MI_PART=1/4` 를 더하면 넷으로 나눈 첫째만 돌린다.
 * 폴더에서 한글 md 를 모두 찾아, 화면의 글자마다 붙은 줄 번호의 원문 줄에 그 글자가 있는지 센다.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import markdownit from 'markdown-it';
import { expect, test } from 'vitest';
import { decodeText } from '../src/files.ts';
import { renderMarkdown } from '../src/render/index.ts';

const SKIP = new Set(['node_modules', 'target', '.git', 'vendor', '.venv']);
function* markdown(dir: string): Generator<string> {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory() && !SKIP.has(entry.name)) yield* markdown(join(dir, entry.name));
    else if (entry.isFile() && entry.name.endsWith('.md')) yield join(dir, entry.name);
  }
}

const { unescapeAll } = markdownit().utils;
/** 엔티티, 백슬래시, URL 인코딩, 공백처럼 화면과 원문의 표기만 다른 것을 푼다. */
const plain = (text: string) => unescapeAll(text)
  .replace(/(?:%[0-9a-f]{2})+/gi, run => { try { return decodeURIComponent(run); } catch { return run; } })
  .replace(/[\s\\]+/g, '');

const [part, parts] = (process.env.MI_PART ?? '1/1').split('/').map(Number) as [number, number];
test('줄 번호', () => {
  const root = process.env.MI_CORPUS;
  if (!root) throw new Error('MI_CORPUS 가 없습니다');
  let [files, pieces, slowest] = [0, 0, 0];
  const wrong: string[] = [];
  [...markdown(root)].forEach((path, i) => {
    if (i % parts !== part - 1) return;
    const source = decodeText(readFileSync(path));
    if (!/[가-힣]/.test(source)) return;
    files++;
    const lines = source.split(/\r\n?|\n/).map(plain);
    const began = performance.now();
    const { html } = renderMarkdown(source);
    slowest = Math.max(slowest, performance.now() - began);
    const body = new DOMParser().parseFromString(html, 'text/html').body;
    for (const span of body.querySelectorAll<HTMLElement>('[data-l]')) {
      const text = plain(span.textContent!);
      if (!text) continue;
      pieces++;
      if (!lines[Number(span.dataset.l) - 1]?.includes(text)) wrong.push(`${path}:${span.dataset.l} ${span.textContent!.slice(0, 60)}`);
    }
  });
  process.stdout.write(`${JSON.stringify({ part, files, pieces, wrong: wrong.length, slowestMs: Math.round(slowest) })}\n${wrong.map(w => `${w}\n`).join("")}`);
  expect(files).toBeGreaterThan(0);
  expect(wrong.length).toBeLessThanOrEqual(20);
});
