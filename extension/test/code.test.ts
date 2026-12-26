import { expect, test } from 'vitest';
import { buildDoc } from '../src/doc.ts';
import { languageOf } from '../src/render/code.ts';

const lines = (source: string, name = 'a.ts') =>
  [...buildDoc(`file:///D:/r/${name}`, source).body.querySelectorAll<HTMLElement>('[data-l]')].map(e => [Number(e.dataset.l), e.textContent]);

test('원문 줄마다 번호가 붙는다', () =>
  expect(lines('const a = 1;\n\n  // 끝\n')).toEqual([[1, 'const a = 1;\n'], [2, '\n'], [3, '  // 끝\n']]));
test('CRLF 와 BOM 이 있어도 같다', () =>
  expect(lines('\uFEFFa\r\n\r\nb')).toEqual([[1, 'a\n'], [2, '\n'], [3, 'b\n']]));
test('여러 줄 주석과 문자열도 줄마다 나뉜다', () => {
  const doc = buildDoc('file:///D:/r/a.ts', '/* 하나\n둘 */\nconst s = `셋\n넷`;\n');
  const { index } = doc.dom;
  for (const [word, line] of [['하나', 1], ['둘', 2], ['셋', 3], ['넷', 4]] as const) {
    const start = index.text.indexOf(word);
    expect(index.linesOf({ start, end: start + word.length }), word).toEqual([line, line]);
  }
});
test('md 문법과 HTML 이 들어 있어도 글자 그대로다', () => {
  const { body, headings } = buildDoc('file:///D:/r/a.txt', '# 제목 아님\n```\n<img src=x onerror=alert(1)> &amp;\n');
  expect(headings).toEqual([]);
  expect(body.querySelector('img, h1')).toBeNull();
  expect(body.textContent).toBe('# 제목 아님\n```\n<img src=x onerror=alert(1)> &amp;\n');
});
test('빈 파일', () => expect(lines('')).toEqual([]));
test.each([
  ['a.ts', 'ts'], ['A.CS', 'cs'], ['Makefile', 'makefile'], ['a.jsonl', 'json'], ['Cargo.lock', 'ini'], ['.editorconfig', 'ini'],
  ['c', null], ['LICENSE', null], ['a.unknown', null],
])('%s 의 언어는 %s', (name, language) => expect(languageOf(name)).toBe(language));
