import type { Heading, LineRange, Span } from './types.ts';

/** 화면의 글자 조각. block 이 다르면 사이에 공백이 있는 것으로 본다. */
export type Piece = { text: string; lines: LineRange; block: number };

/** 화면의 글자를 공백을 줄여 한 줄로 이은 것. 선택과 메모의 위치는 모두 이 글자의 구간으로 다룬다. */
export type DocIndex = {
  text: string;
  headings: Heading[];
  /** offsets[i][k] 는 조각 i 의 k 번째 글자가 text 에서 갖는 자리다. */
  offsets: number[][];
  /** 공백만 걸친 줄은 넣지 않는다. */
  linesOf(span: Span): LineRange;
  /** 줄 범위에 든 글자. 없으면 그다음 글자가 있는 줄, 그것도 없으면 마지막 줄이다. 빈 문서면 null */
  spanOfLines(range: LineRange): Span | null;
};

export function buildIndex(pieces: Piece[], headings: Heading[]): DocIndex {
  const chars: string[] = [];
  const lines: LineRange[] = [];
  let gap = false; // 다음 글자 앞에 공백을 넣을지
  let block: number | undefined;
  const offsets = pieces.map(piece => {
    if (piece.block !== block) gap = true;
    block = piece.block;
    return Array.from({ length: piece.text.length }, (_, k) => {
      const char = piece.text[k]!;
      if (/\s/.test(char)) {
        gap = true;
        return chars.length; // 뒤에 글자가 오면 그 앞의 공백 자리가 된다
      }
      if (gap && chars.length) {
        chars.push(' ');
        lines.push(piece.lines);
      }
      gap = false;
      chars.push(char);
      lines.push(piece.lines);
      return chars.length - 1;
    });
  });
  const text = chars.join('');
  return {
    text, headings, offsets,
    linesOf({ start, end }) {
      let [min, max] = [Infinity, -Infinity];
      for (let i = start; i < end; i++) {
        if (text[i] === ' ') continue;
        min = Math.min(min, lines[i]![0]);
        max = Math.max(max, lines[i]![1]);
      }
      return [min, max];
    },
    spanOfLines([first, last]) {
      if (!text) return null;
      let start = lines.findIndex(line => line[1] >= first);
      if (start < 0) start = lines.findIndex(line => line[1] === lines.at(-1)![1]);
      if (text[start] === ' ') start++; // 블록 사이 공백은 다음 글자의 줄을 갖는다
      const until = Math.max(last, lines[start]![0]);
      let end = start;
      while (end < text.length && lines[end]![0] <= until) end++;
      return { start, end: text[end - 1] === ' ' ? end - 1 : end };
    },
  };
}
