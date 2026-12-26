import type { DocIndex } from './text-index.ts';
import type { Anchor, Memo, MemoSet, Span } from './types.ts';

const CONTEXT = 32;

/** 구간을 저장할 수 있는 위치로 바꾼다. 앞뒤 공백은 빼고, 남는 글자가 없으면 null 이다. */
export function makeAnchor(index: DocIndex, { start, end }: Span): { anchor: Anchor; span: Span } | null {
  const { text } = index;
  while (start < end && text[start] === ' ') start++;
  while (end > start && text[end - 1] === ' ') end--;
  if (start >= end) return null;
  const span = { start, end };
  const lines = index.linesOf(span);
  return {
    span,
    anchor: {
      quote: text.slice(start, end),
      before: text.slice(Math.max(0, start - CONTEXT), start),
      after: text.slice(end, end + CONTEXT),
      section: index.headings.findLast(heading => heading.line <= lines[0])?.text ?? null,
      lines,
    },
  };
}

/** 바뀐 문서에서 위치를 다시 찾는다. 하나로 가려지지 않으면 엉뚱한 곳을 가리키느니 null 을 돌려준다. */
export function relocate(index: DocIndex, anchor: Anchor): Span | null {
  const { text } = index;
  const { quote, before, after } = anchor;
  let found: Span[] = [];
  for (let start = text.indexOf(quote); start >= 0; start = text.indexOf(quote, start + 1)) {
    found.push({ start, end: start + quote.length });
  }
  const narrow = (same: (span: Span) => boolean) => {
    const rest = found.length > 1 ? found.filter(same) : found;
    if (rest.length) found = rest;
  };
  narrow(({ start, end }) => text.endsWith(before, start) && text.startsWith(after, end));
  narrow(span => makeAnchor(index, span)?.anchor.section === anchor.section);
  return found.length === 1 ? found[0]! : null;
}

function placeMemo(index: DocIndex, version: string, memo: Memo): Memo {
  const { origin } = memo;
  if (origin.version === version) return { ...memo, anchor: origin.anchor, span: origin.span };
  const span = relocate(index, origin.anchor);
  const placed = span && makeAnchor(index, span);
  if (!placed) return { ...memo, anchor: origin.anchor, span: null };
  const { before, after } = origin.anchor;
  const sure = index.text.endsWith(before, placed.span.start) && index.text.startsWith(after, placed.span.end);
  return { ...memo, ...placed, origin: sure ? { version, ...placed } : origin };
}

/** 메모를 version 판의 문서에 맞춘다. */
export function placeMemos(index: DocIndex, version: string, set: MemoSet): MemoSet {
  if (set.version === version) return set;
  return { version, memos: set.memos.map(memo => placeMemo(index, version, memo)) };
}
