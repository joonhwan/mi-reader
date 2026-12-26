// @vitest-environment node
import { expect, test } from 'vitest';
import { makeAnchor, placeMemos, relocate } from '../src/anchor.ts';
import { buildIndex } from '../src/text-index.ts';
import type { Heading } from '../src/types.ts';
import { at, idx, memoSet, sel, withHeadings } from './helpers.ts';

test('이어진 공백은 한 칸, 블록 사이도 한 칸', () => {
  expect(idx('가  나', '다').text).toBe('가 나 다');
  expect(idx(' 가 ', '', ' 나').text).toBe('가 나');
});
test('같은 블록의 조각은 붙여 잇는다', () =>
  expect(buildIndex([{ text: '굵', lines: [1, 1], block: 0 }, { text: '게', lines: [1, 1], block: 0 }], []).text).toBe('굵게'));
test('원래 글자의 자리를 안다', () => {
  const index = idx('가  나', ' 다');
  expect(index.offsets[0]!.map(o => index.text[o])).toEqual(['가', ' ', ' ', '나']);
  expect(index.text[index.offsets[1]![1]!]).toBe('다');
});
test('구간의 줄 범위에 공백만 걸친 줄은 넣지 않는다', () => {
  const index = idx('가', '나', '다');
  expect(index.linesOf({ start: 0, end: 3 })).toEqual([1, 2]);
  expect(index.linesOf({ start: 0, end: 4 })).toEqual([1, 2]);
});
test('줄 범위를 구간으로 바꾼다', () => {
  const index = buildIndex([[2, '가'], [4, '나'], [5, '다'], [9, '라']].map(([line, text], block) =>
    ({ text: text as string, lines: [line as number, line as number], block })), []);
  const text = (first: number, last: number) => {
    const { start, end } = index.spanOfLines([first, last])!;
    return index.text.slice(start, end);
  };
  expect(text(4, 5)).toBe('나 다');
  expect(text(3, 3)).toBe('나'); // 빈 줄이면 다음 글자가 있는 줄
  expect(text(6, 7)).toBe('라');
  expect(text(300, 300)).toBe('라'); // 문서보다 크면 마지막 줄
  expect(idx('').spanOfLines([1, 1])).toBeNull();
});

test('앞뒤 공백을 뺀 위치를 만든다', () => {
  const index = idx('가 나 다');
  expect(makeAnchor(index, { start: 1, end: 4 })).toEqual({
    span: { start: 2, end: 3 }, anchor: { quote: '나', before: '가 ', after: ' 다', section: null, lines: [1, 1] },
  });
  expect(makeAnchor(index, { start: 1, end: 2 })).toBeNull();
});
test('섹션은 첫 줄이거나 그 위에서 가장 가까운 제목', () => {
  const h = (text: string, line: number): Heading => ({ level: 1, text, slug: text, line });
  const index = withHeadings([h('하나', 2), h('둘', 4)], '머리말', '하나', '가', '둘', '라');
  const section = (word: string) => makeAnchor(...sel(index, word))!.anchor.section;
  expect(['머리말', '하나', '가', '둘', '라'].map(section)).toEqual([null, '하나', '하나', '둘', '둘']);
});

test('한 번만 나오면 멀리 옮겨져도 찾는다', () => {
  const { anchor } = makeAnchor(...sel(idx('3회 재시도'), '3회 재시도'))!;
  const next = idx('a', 'b', 'c', '3회 재시도');
  expect(next.linesOf(relocate(next, anchor)!)).toEqual([4, 4]);
});
test('여러 번 나오면 앞뒤 글자로 가린다', () => {
  const { anchor } = makeAnchor(...sel(idx('파일 저장 실패', '설정 저장 성공'), '저장', 1))!;
  const next = idx('새 줄', '파일 저장 실패', '설정 저장 성공');
  expect(next.linesOf(relocate(next, anchor)!)).toEqual([3, 3]);
});
test('앞뒤 글자가 달라졌으면 섹션으로 가린다', () => {
  const h = (text: string, line: number): Heading => ({ level: 1, text, slug: text, line });
  const { anchor } = makeAnchor(...sel(withHeadings([h('A', 1), h('B', 3)], 'A', '값 저장', 'B', '값 저장'), '저장', 1))!;
  const next = withHeadings([h('A', 1), h('B', 3)], 'A', '새 저장', 'B', '새 저장 끝');
  expect(next.linesOf(relocate(next, anchor)!)).toEqual([4, 4]);
});
test('가릴 수 없으면 잃음', () => {
  const { anchor } = makeAnchor(...sel(idx('같은 말', '같은 말', '같은 말'), '같은 말', 1))!;
  expect(relocate(idx('같은 말', '같은 말', '같은 말', '같은 말', '같은 말'), anchor)).toBeNull();
  expect(relocate(idx('다른 글'), anchor)).toBeNull();
});

test('문서가 그대로면 되풀이되는 문장의 메모도 자리를 지킨다', () => {
  const index = idx('같은 말', '같은 말', '같은 말');
  const set = memoSet('v1', index, '같은 말', 1);
  expect(placeMemos(index, 'v1', set)).toEqual(set);
});
test('옮긴 메모는 새 자리의 줄과 앞뒤 글자를 갖는다', () => {
  const next = idx('새 줄', '3회 재시도');
  const [memo] = placeMemos(next, 'v2', memoSet('v1', idx('3회 재시도'), '3회 재시도')).memos;
  expect(memo!.anchor).toMatchObject({ lines: [2, 2], before: '새 줄 ' });
});
test('잃었던 메모는 내용이 돌아오면 다시 찾는다', () => {
  const index = idx('가', '3회 재시도');
  const lost = placeMemos(idx(''), 'v2', memoSet('v1', index, '3회 재시도'));
  expect(lost.memos[0]!.span).toBeNull();
  expect(lost.memos[0]!.anchor.lines).toEqual([2, 2]);
  expect(placeMemos(index, 'v1', lost).memos[0]!.span).toEqual(at(index, '3회 재시도'));
});

const h = (text: string, line: number): Heading => ({ level: 1, text, slug: text, line });
test('잠깐 다른 곳에 붙었어도 문서가 돌아오면 제자리로 온다', () => {
  const whole = withHeadings([h('A', 1), h('B', 3)], 'A', '값을 저장한다', 'B', '꼭 저장한다');
  const half = placeMemos(withHeadings([h('A', 1)], 'A', '값을 저장한다'), 'v2', memoSet('v1', whole, '저장한다', 1));
  expect(placeMemos(whole, 'v1', half).memos[0]!.anchor).toMatchObject({ section: 'B', lines: [4, 4] });
  const edited = withHeadings([h('A', 2), h('B', 4)], '새 줄', 'A', '값을 저장한다', 'B', '꼭 저장한다');
  expect(placeMemos(edited, 'v3', half).memos[0]!.anchor).toMatchObject({ section: 'B', lines: [5, 5] });
});
test('되풀이되는 문장도 비었다가 그대로 돌아오면 제자리를 찾는다', () => {
  const index = idx('같은 말', '같은 말', '같은 말');
  const set = memoSet('v1', index, '같은 말', 1);
  expect(placeMemos(index, 'v1', placeMemos(idx(''), 'v2', set)).memos[0]!.span).toEqual(set.memos[0]!.span);
});
test('앞뒤 글자까지 맞게 옮긴 자리는 새 기준이 된다', () => {
  const moved = placeMemos(idx('머리', '가', '3회 재시도', '나'), 'v2', memoSet('v1', idx('가', '3회 재시도', '나'), '3회 재시도'));
  expect(moved.memos[0]!.origin).toMatchObject({ version: 'v2', anchor: { lines: [3, 3] } });
});
