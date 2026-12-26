import type { MarkdownIt, StateCore, StateInline, Token } from 'markdown-it';

/** 인라인 토큰이 원문의 어디에서 나왔는지 `meta.pos` 에 적는다. markdown-it 은 이 자리를 알려 주지 않는다. */
function recordPositions(md: MarkdownIt): void {
  md.inline.State = class extends md.inline.State {
    override push(...args: Parameters<StateInline['push']>): Token {
      const { pos } = this;
      const token = super.push(...args);
      token.meta = { pos };
      return token;
    }
    /** 모아 둔 글자는 원문 그대로이고 줄을 넘지 않는다. 지금 자리에서 거슬러 처음 만나는 것이 그 글자다. */
    override pushPending(): Token {
      const pos = this.src.lastIndexOf(this.pending, this.pos - this.pending.length);
      const token = super.pushPending();
      token.meta = { pos: Math.max(0, pos) };
      return token;
    }
  };
}

/** 인라인 토큰마다 원문 줄 번호를 붙인다(`meta.line`). `meta.next` 는 바로 뒤 토큰의 줄이다. */
function annotateInline(inline: Token, firstLine: number): void {
  const source = inline.content;
  const flat = source.replaceAll('\n', ' '); // 인라인 코드 안의 줄바꿈은 공백으로 바뀌어 있다
  let [line, from] = [firstLine, 0];
  let before: Token | undefined;
  for (const token of inline.children ?? []) {
    const pos = Number(token.meta?.pos ?? from);
    for (let at = source.indexOf('\n', from); at >= 0 && at < pos; at = source.indexOf('\n', from)) {
      line++;
      from = at + 1;
    }
    token.meta = { line };
    if (token.type === 'code_inline') {
      const start = flat.indexOf(token.content, pos);
      token.meta.source = source.slice(start, start + token.content.length);
      token.meta.line = line + source.slice(pos, start).split('\n').length - 1;
    }
    if (before) before.meta = { ...before.meta, next: line };
    before = token;
  }
}

/** 주소를 링크로 바꾸는 규칙이 나눈 토큰에는 줄 번호가 없다. 나누기 전의 줄을 이어받는다. */
function inheritLines(state: StateCore): void {
  for (const inline of state.tokens) {
    let line: unknown = inline.meta?.first;
    if (!line) continue;
    for (const token of inline.children ?? []) {
      token.meta ??= { line };
      line = token.meta.next ?? token.meta.line;
    }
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
      if (!map) continue;
      token.meta = { ...token.meta, first: map[0] + 1 };
      annotateInline(token, map[0] + 1);
    }
  }
}

/** HTML 블록 앞에 두는 주석의 머리. 뒤에 `시작-끝` 이 온다. */
export const LINE_MARK = 'mi:';
export const lineSpan = (line: unknown, html: string) => `<span data-l="${line}">${html}</span>`;

/** 줄 번호는 다른 core 규칙이 토큰을 나누거나 바꾸기 전에 붙인다. 알림 상자, 체크리스트보다 먼저 등록한다. */
export function linesPlugin(md: MarkdownIt): void {
  const { escapeHtml } = md.utils;
  recordPositions(md);
  md.core.ruler.after('inline', 'mi_lines', annotate);
  md.core.ruler.push('mi_inherit_lines', inheritLines);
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
  // HTML 블록은 감쌀 수 없다(여는 태그만 있을 수 있다). 바로 앞에 줄 범위를 적은 주석을 둔다.
  // 요소를 두면 `<table>` 안에서는 HTML 파서가 표 밖으로 옮겨 버린다.
  md.renderer.rules.html_block = (tokens, i) => `<!--${LINE_MARK}${tokens[i]!.meta?.range}-->${tokens[i]!.content}`;
}
