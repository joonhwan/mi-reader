import type { MarkdownIt, StateCore, Token } from 'markdown-it';

const ALERT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i;

/** `> [!NOTE]` 인용을 알림 상자로 바꾼다. 상자의 이름은 CSS 가 붙인다. */
function alerts(state: StateCore): void {
  const { tokens } = state;
  for (let i = 0; i < tokens.length; i++) {
    const [quote, paragraph, inline] = tokens.slice(i, i + 3);
    if (quote?.type !== 'blockquote_open' || paragraph?.type !== 'paragraph_open' || inline?.type !== 'inline') continue;
    const [first, second] = inline.children!;
    const kind = first?.type === 'text' && (!second || second.type === 'softbreak') && ALERT.exec(first.content)?.[1];
    if (!kind) continue;
    quote.attrJoin('class', `mi-alert mi-alert-${kind.toLowerCase()}`);
    inline.children!.splice(0, 2);
    if (!inline.children!.length) tokens.splice(i + 1, 3);
  }
}

function checklists(state: StateCore): void {
  state.tokens.forEach((item, i) => {
    const inline = state.tokens[i + 2];
    if (item.type !== 'list_item_open' || inline?.type !== 'inline') return;
    const first: Token | undefined = inline.children![0];
    const mark = first?.type === 'text' && /^\[([ xX])\]\s+/.exec(first.content);
    if (!first || !mark) return;
    first.content = first.content.slice(mark[0].length);
    const box = new state.Token('html_inline', '', 0);
    box.content = `<input type="checkbox" disabled${mark[1] === ' ' ? '' : ' checked'}> `;
    inline.children!.unshift(box);
    item.attrJoin('class', 'mi-task');
  });
}

/** 정리할 때 style 속성을 지우므로 표 정렬을 align 으로 옮긴다. */
function tableAlign(state: StateCore): void {
  for (const token of state.tokens) {
    if (token.type !== 'th_open' && token.type !== 'td_open') continue;
    const align = /text-align:\s*(\w+)/.exec(String(token.attrGet('style') ?? ''))?.[1];
    if (align) token.attrSet('align', align);
  }
}

export function gfmPlugin(md: MarkdownIt): void {
  md.core.ruler.push('mi_alerts', alerts);
  md.core.ruler.push('mi_checklists', checklists);
  md.core.ruler.push('mi_table_align', tableAlign);
}
