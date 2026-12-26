import type { Doc } from '../doc.ts';
import type { Memo } from '../types.ts';
import { el } from './dom.ts';

export type PanelActions = { open(memo: Memo, from: HTMLElement): void; copyAll(): void; undo: (() => void) | null };

/** 오른쪽 아래의 메모 목록. memos 는 정렬돼 있어야 한다. */
export function renderPanel(section: HTMLElement, memos: Memo[], { open, copyAll, undo }: PanelActions): void {
  const items = memos.map((memo, i) => {
    const lost = memo.span ? [] : [el('strong', { class: 'mi-lost' }, '위치를 잃음')];
    const button = el('button', { type: 'button', onclick: () => open(memo, button) },
      el('span', { class: 'mi-number' }, String(i + 1)), ...lost, el('q', {}, memo.anchor.quote), el('span', { class: 'mi-note' }, memo.note));
    return el('li', {}, button);
  });
  section.replaceChildren(
    ...(memos.length ? [el('h2', {}, `메모 ${memos.length}개`), el('ol', {}, ...items)] : []),
    ...(memos.length ? [el('button', { type: 'button', class: 'mi-primary', onclick: copyAll }, '모두 복사')] : []),
    ...(undo ? [el('button', { type: 'button', onclick: undo }, '되돌리기')] : []),
  );
}

/** 메모를 단 글자에 색을 칠하고 끝에 번호를 띄운다. 본문 DOM 은 바꾸지 않는다. */
export function renderMarks(layer: HTMLElement, doc: Doc, memos: Memo[], open: PanelActions['open']): void {
  const ranges: Range[] = [];
  const base = layer.getBoundingClientRect();
  const taken = new Map<string, number>();
  layer.replaceChildren(...memos.flatMap((memo, i) => {
    const own = memo.span ? doc.dom.rangesOf(memo.span) : [];
    const end = [...(own.at(-1)?.getClientRects() ?? [])].at(-1);
    if (!end) return [];
    ranges.push(...own);
    const spot = `${Math.round(end.right)},${Math.round(end.top)}`;
    const nth = taken.get(spot) ?? 0; // 같은 자리에서 끝나는 메모는 옆으로 늘어놓는다
    taken.set(spot, nth + 1);
    const badge = el('button', { type: 'button', class: 'mi-badge', 'aria-label': `메모 ${i + 1}`, title: memo.note, onclick: () => open(memo, badge) }, String(i + 1));
    badge.style.left = `${end.right - base.left + nth * 20}px`;
    badge.style.top = `${end.top - base.top - 8}px`;
    return [badge];
  }));
  if (ranges.length) CSS.highlights.set('mi-memo', new Highlight(...ranges));
  else CSS.highlights.delete('mi-memo');
}

/** 화면의 한 점에 있는 메모 */
export function memoAt(doc: Doc, memos: Memo[], x: number, y: number): Memo | undefined {
  return memos.find(memo => memo.span && doc.dom.rangesOf(memo.span).some(range =>
    [...range.getClientRects()].some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)));
}
