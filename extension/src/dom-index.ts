import { type DocIndex, type Piece, buildIndex } from './text-index.ts';
import type { Heading, LineRange, Span } from './types.ts';

/** 본문 DOM 의 글자와 색인을 잇는다. 본문의 글자 노드를 나누거나 바꾸면 안 된다. */
export type DomIndex = {
  index: DocIndex;
  /** 본문에 걸린 글자가 없으면 null */
  spanOf(range: Range): Span | null;
  /** 구간에 걸린 글자들. 본문 순서다. */
  rangesOf(span: Span): Range[];
  /** 블록 from 을 다른 모습 to 로 바꾼 뒤 부른다. to 안을 선택하면 from 전체를 선택한 것으로 본다. */
  alias(from: Element, to: Element): void;
};

const BLOCKS = 'p,li,h1,h2,h3,h4,h5,h6,td,th,caption,pre,blockquote,div,summary,details,dt,dd,figcaption,section,article';

export function indexDom(root: HTMLElement, headings: Heading[]): DomIndex {
  const nodes: Text[] = [];
  const pieces: Piece[] = [];
  let range: LineRange = [1, 1];
  let block = 0;
  let owner: Element | null = null;
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as HTMLElement;
      const [first, last] = element.dataset?.b?.split('-').map(Number) ?? [];
      if (first && last) range = [first, last];
      if (element.localName === 'br') block++;
      continue;
    }
    const text = node as Text;
    const parent = text.parentElement!;
    if (parent.closest(BLOCKS) !== owner) block++;
    owner = parent.closest(BLOCKS);
    // 줄 번호가 없는 글자(HTML 블록, mermaid)는 가장 최근에 지나온 블록의 줄 범위를 쓴다.
    const line = Number(parent.closest<HTMLElement>('[data-l]')?.dataset.l);
    nodes.push(text);
    pieces.push({ text: text.data, lines: line ? [line, line] : range, block });
  }
  const index = buildIndex(pieces, headings);
  const aliases: { element: Element; span: Span }[] = [];

  /** 글자 노드 i 의 [from, to) 에서 공백이 아닌 글자가 차지하는 구간 */
  function spanIn(i: number, from: number, to: number): Span | null {
    const { data } = nodes[i]!;
    while (from < to && /\s/.test(data[from]!)) from++;
    while (to > from && /\s/.test(data[to - 1]!)) to--;
    return from < to ? { start: index.offsets[i]![from]!, end: index.offsets[i]![to - 1]! + 1 } : null;
  }
  const union = (a: Span | null, b: Span | null): Span | null =>
    a && b ? { start: Math.min(a.start, b.start), end: Math.max(a.end, b.end) } : a ?? b;

  /** 끝점만 닿은 것은 걸친 것으로 보지 않는다. */
  function covers(selection: Range, element: Element): boolean {
    if (!selection.intersectsNode(element)) return false;
    const part = element.ownerDocument.createRange();
    part.selectNodeContents(element);
    if (part.compareBoundaryPoints(Range.START_TO_START, selection) < 0) part.setStart(selection.startContainer, selection.startOffset);
    if (part.compareBoundaryPoints(Range.END_TO_END, selection) > 0) part.setEnd(selection.endContainer, selection.endOffset);
    return part.toString().trim() !== '';
  }

  return {
    index,
    spanOf(selection) {
      let span: Span | null = null;
      nodes.forEach((node, i) => {
        if (!selection.intersectsNode(node)) return;
        const from = node === selection.startContainer ? selection.startOffset : 0;
        const to = node === selection.endContainer ? selection.endOffset : node.length;
        span = union(span, spanIn(i, from, to));
      });
      for (const alias of aliases) if (covers(selection, alias.element)) span = union(span, alias.span);
      return span;
    },
    rangesOf({ start, end }) {
      const ranges: Range[] = [];
      nodes.forEach((node, i) => {
        if (!root.contains(node)) return;
        const offsets = index.offsets[i]!;
        const inside = (k: number) => !/\s/.test(node.data[k]!) && offsets[k]! >= start && offsets[k]! < end;
        let from = 0;
        let to = node.length;
        while (from < to && !inside(from)) from++;
        while (to > from && !inside(to - 1)) to--;
        if (from === to) return;
        const range = node.ownerDocument.createRange();
        range.setStart(node, from);
        range.setEnd(node, to);
        ranges.push(range);
      });
      for (const { element, span } of aliases) {
        if (span.start >= end || span.end <= start) continue;
        const range = element.ownerDocument.createRange();
        range.selectNodeContents(element);
        ranges.push(range);
      }
      return ranges.sort((a, b) => a.compareBoundaryPoints(Range.START_TO_START, b));
    },
    alias(from, to) {
      const span = nodes.reduce<Span | null>((sum, node, i) => (from.contains(node) ? union(sum, spanIn(i, 0, node.length)) : sum), null);
      if (span) aliases.push({ element: to, span });
    },
  };
}
