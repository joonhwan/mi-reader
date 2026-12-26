import { makeAnchor } from '../src/anchor.ts';
import { type DocIndex, buildIndex } from '../src/text-index.ts';
import type { Heading, MemoSet, Span } from '../src/types.ts';

/** 줄마다 블록 하나씩인 색인 */
export const idx = (...lines: string[]): DocIndex => withHeadings([], ...lines);
export const withHeadings = (headings: Heading[], ...lines: string[]): DocIndex =>
  buildIndex(lines.map((text, i) => ({ text, lines: [i + 1, i + 1], block: i })), headings);

/** 낱말이 nth 번째(0부터) 나오는 구간 */
export function at(index: DocIndex, word: string, nth = 0): Span {
  let start = -1;
  for (let i = 0; i <= nth; i++) start = index.text.indexOf(word, start + 1);
  if (start < 0) throw new Error(`${word} 가 없다`);
  return { start, end: start + word.length };
}
export const sel = (index: DocIndex, word: string, nth = 0): [DocIndex, Span] => [index, at(index, word, nth)];
export const memoSet = (version: string, index: DocIndex, word: string, nth = 0): MemoSet => {
  const made = makeAnchor(...sel(index, word, nth))!;
  return { version, memos: [{ id: '1', note: '', ...made, origin: { version, ...made } }] };
};
