import type { Doc } from '../doc.ts';
import { t } from '../i18n.ts';
import { saveSettings } from '../settings.ts';
import type { Memo } from '../types.ts';
import { el } from './dom.ts';

export type PanelActions = { open(memo: Memo, from: HTMLElement): void; copyAll(): void; undo: (() => void) | null };

/** 목차 위의 메모 줄. 개수를 누르면 목록을 펼친다. 펼친 상태는 section 의 mi-open 이다. memos 는 정렬돼 있어야 한다. */
export function renderPanel(section: HTMLElement, memos: Memo[], { open, copyAll, undo }: PanelActions): void {
  const items = memos.map((memo, i) => {
    const lost = memo.span ? [] : [el('strong', { class: 'mi-lost' }, t.lost)];
    const button = el('button', { type: 'button', onclick: () => open(memo, button) },
      el('span', { class: 'mi-number' }, String(i + 1)), ...lost, el('q', {}, memo.anchor.quote), el('span', { class: 'mi-note' }, memo.note));
    return el('li', {}, button);
  });
  const count = el('button', { type: 'button', class: 'mi-count', onclick: () => {
    const open = section.classList.toggle('mi-open');
    count.setAttribute('aria-expanded', String(open));
    void saveSettings({ memos: open });
  } }, t.noteCount(memos.length));
  count.setAttribute('aria-expanded', String(section.classList.contains('mi-open')));
  section.replaceChildren(
    el('div', { class: 'mi-memo-head' }, count,
      ...(undo ? [el('button', { type: 'button', onclick: undo }, t.undo)] : []),
      ...(memos.length ? [el('button', { type: 'button', class: 'mi-primary', onclick: copyAll }, t.copyAll)] : [])),
    memos.length ? el('ol', {}, ...items) : el('p', {}, t.noNotes),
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
    const badge = el('button', { type: 'button', class: 'mi-badge', 'aria-label': t.noteNumber(i + 1), title: memo.note, onclick: () => open(memo, badge) }, String(i + 1));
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
