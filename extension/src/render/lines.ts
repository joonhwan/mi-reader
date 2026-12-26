import type { MarkdownIt, StateCore, Token } from 'markdown-it';

const lineBreaks = (text: string) => text.split('\n').length - 1;

/**
 * 인라인 조각마다 원문 줄 번호를 붙인다(`meta.line`).
 * markdown-it 은 블록의 줄 범위만 주므로, 조각의 글자를 블록 원문에서 앞에서부터 차례로 찾아 줄을 센다.
 */
function annotateInline(inline: Token, firstLine: number): void {
  const source = inline.content;
  const flat = source.replaceAll('\n', ' '); // 인라인 코드 안의 줄바꿈은 공백으로 바뀌어 있다
  const lineAt = (offset: number) => firstLine + lineBreaks(source.slice(0, offset));
  let cursor = 0;
  for (const token of inline.children ?? []) {
    if (token.type === 'softbreak' || token.type === 'hardbreak') {
      const next = source.indexOf('\n', cursor);
      if (next >= 0) cursor = next + 1;
      continue;
    }
    if (!token.content) continue;
    // 엔티티나 백슬래시처럼 원문과 표기가 다르면 찾지 못한다. 그때는 지금 줄을 쓴다.
    const found = flat.indexOf(token.content, cursor);
    const start = found < 0 ? cursor : found;
    const end = found < 0 ? cursor : found + token.content.length;
    token.meta = { ...token.meta, line: lineAt(start), source: found < 0 ? token.content : source.slice(start, end) };
    cursor = end;
  }
}

function annotate(state: StateCore): void {
  const lines = state.src.split('\n');
  const open: Token[] = [];
  for (const token of state.tokens) {
    if (token.map) {
      const start = token.map[0] + 1;
      let end = token.map[1];
      while (end > start && !lines[end - 1]?.trim()) end--;
      token.meta = { ...token.meta, range: `${start}-${end}` };
      if (token.nesting === 1) token.attrSet('data-b', `${start}-${end}`);
    }
    if (token.nesting === 1) open.push(token);
    if (token.nesting === -1) open.pop();
    if (token.type === 'inline') {
      // 표의 칸에는 줄 정보가 없을 수 있어 바깥 행에서 빌린다.
      const map = token.map ?? open.findLast(outer => outer.map)?.map;
      if (map) annotateInline(token, map[0] + 1);
    }
  }
}

export const lineSpan = (line: unknown, html: string) => `<span data-l="${line}">${html}</span>`;

/** 다른 core 규칙이 글자를 바꾸기 전에 붙여야 하므로 알림 상자, 체크리스트보다 먼저 등록한다. */
export function linesPlugin(md: MarkdownIt): void {
  const { escapeHtml } = md.utils;
  md.core.ruler.push('mi_lines', annotate);
  md.renderer.rules.text = (tokens, i) => {
    const token = tokens[i]!;
    return token.content && lineSpan(token.meta?.line, escapeHtml(token.content));
  };
  md.renderer.rules.code_inline = (tokens, i) => {
    const token = tokens[i]!;
    const parts = String(token.meta?.source ?? token.content).split('\n');
    const html = parts.map((part, k) =>
      lineSpan(Number(token.meta?.line) + k, escapeHtml(part) + (k < parts.length - 1 ? ' ' : '')));
    return `<code>${html.join('')}</code>`;
  };
  // HTML 블록은 감쌀 수 없다(여는 태그만 있을 수 있다). 바로 앞에 줄 범위를 적은 빈 표시를 둔다.
  md.renderer.rules.html_block = (tokens, i) =>
    `<span data-b="${tokens[i]!.meta?.range}"></span>${tokens[i]!.content}`;
}
