import { t } from './i18n.ts';
import type { Anchor, Memo } from './types.ts';

const QUOTE_MAX = 40;

function shorten(quote: string): string {
  const chars = [...quote];
  return chars.length > QUOTE_MAX ? `${chars.slice(0, QUOTE_MAX).join('')}…` : quote;
}

/** `docs/design.md:42 (§3.2 재시도 정책) "3회까지 재시도한다"` */
export function formatRef(path: string, { quote, section, lines: [first, last] }: Anchor, lost = false): string {
  const text = `"${shorten(quote)}"`;
  if (lost) return `${path} (${t.lostRef(first)}) ${text}`;
  const line = first === last ? `${first}` : `${first}-${last}`;
  return `${path}:${line} ${section === null ? '' : `(§${section}) `}${text}`;
}

/** 문서에 나온 순서대로 적고, 위치를 잃은 메모는 옛 줄 번호 순서로 맨 뒤에 둔다. */
export function sortMemos(memos: Memo[]): Memo[] {
  return memos.toSorted((a, b) => {
    if (a.span && b.span) return a.span.start - b.span.start;
    if (!a.span && !b.span) return a.anchor.lines[0] - b.anchor.lines[0];
    return a.span ? -1 : 1;
  });
}

export function formatMemos(path: string, memos: Memo[]): string {
  return sortMemos(memos).flatMap(({ anchor, note, span }) => {
    const ref = formatRef(path, anchor, span === null);
    return note.trim() ? [ref, `  → ${note.trim().split(/\r?\n/).join('\n    ')}`] : [ref];
  }).join('\n');
}
