// @vitest-environment node
import { expect, test } from 'vitest';
import { formatMemos, formatRef } from '../src/reference.ts';
import type { Anchor, Memo } from '../src/types.ts';

const a: Anchor = { quote: '3회까지 재시도한다', before: '', after: '', section: '3.2 재시도 정책', lines: [42, 42] };

test('참조', () => {
  expect(formatRef('docs/design.md', a)).toBe('docs/design.md:42 (§3.2 재시도 정책) "3회까지 재시도한다"');
  expect(formatRef('a.md', { ...a, section: null, lines: [42, 45] })).toBe('a.md:42-45 "3회까지 재시도한다"');
  expect(formatRef('docs/design.md', a, true)).toBe('docs/design.md (위치를 잃음, 전에는 42번째 줄) "3회까지 재시도한다"');
});
test('긴 문구는 40자에서 자른다', () => {
  expect(formatRef('a.md', { ...a, section: null, quote: '가'.repeat(41) })).toBe(`a.md:42 "${'가'.repeat(40)}…"`);
  expect(formatRef('a.md', { ...a, section: null, quote: '😀'.repeat(40) })).toBe(`a.md:42 "${'😀'.repeat(40)}"`);
});
test('메모 목록은 문서 순서, 잃은 메모는 맨 뒤', () => {
  const memo = (quote: string, line: number, note: string, start: number | null): Memo => {
    const anchor = { ...a, section: null, quote, lines: [line, line] as [number, number] };
    const span = { start: start ?? 0, end: (start ?? 0) + 1 };
    return { id: quote, note, anchor, span: start === null ? null : span, origin: { version: 'v1', anchor, span } };
  };
  const memos = [memo('가', 88, '  \n', 50), memo('라', 9, '', null), memo('다', 7, '확인', null), memo('나', 42, '첫 줄\n둘째 줄\n', 10)];
  expect(formatMemos('a.md', memos)).toBe([
    'a.md:42 "나"', '  → 첫 줄', '    둘째 줄',
    'a.md:88 "가"',
    'a.md (위치를 잃음, 전에는 7번째 줄) "다"', '  → 확인',
    'a.md (위치를 잃음, 전에는 9번째 줄) "라"'].join('\n'));
});
