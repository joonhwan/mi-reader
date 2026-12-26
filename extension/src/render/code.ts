import hljs from 'highlight.js/lib/common';
import type { MarkdownIt } from 'markdown-it';
import { lineSpan } from './lines.ts';

/** 강조한 HTML 을 줄마다 나눈다. 줄을 넘는 `<span>` 은 줄 끝에서 닫고 다음 줄에서 다시 연다. */
export function splitHighlighted(html: string): string[] {
  const open: string[] = [];
  return html.replace(/\n$/, '').split('\n').map(line => {
    const reopened = open.join('');
    for (const [tag] of line.matchAll(/<span[^>]*>|<\/span>/g)) {
      if (tag === '</span>') open.pop();
      else open.push(tag);
    }
    return reopened + line + '</span>'.repeat(open.length);
  });
}

export function codePlugin(md: MarkdownIt): void {
  const { escapeHtml } = md.utils;
  const numbered = (html: string, firstLine: number) =>
    splitHighlighted(html).map((line, i) => lineSpan(firstLine + i, `${line}\n`)).join('');

  md.renderer.rules.fence = (tokens, i) => {
    const token = tokens[i]!;
    const range = token.meta?.range;
    const lang = token.info.trim().split(/\s+/)[0]!.toLowerCase();
    if (lang === 'mermaid') return `<pre class="mi-mermaid" data-b="${range}">${escapeHtml(token.content)}</pre>\n`;
    const html = hljs.getLanguage(lang)
      ? hljs.highlight(token.content, { language: lang, ignoreIllegals: true }).value
      : escapeHtml(token.content);
    return `<pre data-b="${range}"><code>${token.content ? numbered(html, token.map![0] + 2) : ''}</code></pre>\n`;
  };
  md.renderer.rules.code_block = (tokens, i) => {
    const token = tokens[i]!;
    return `<pre data-b="${token.meta?.range}"><code>${numbered(escapeHtml(token.content), token.map![0] + 1)}</code></pre>\n`;
  };
}
