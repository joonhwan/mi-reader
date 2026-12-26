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

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!);
const highlight = (source: string, language: string | null) =>
  language !== null && hljs.getLanguage(language) ? hljs.highlight(source, { language, ignoreIllegals: true }).value : escapeHtml(source);
const numbered = (html: string, firstLine: number) =>
  splitHighlighted(html).map((line, i) => lineSpan(firstLine + i, `${line}\n`)).join('');

/** 확장자가 언어 이름과 다르거나 확장자가 없는 파일 */
const LANGUAGES: Record<string, string> = {
  makefile: 'makefile', '.editorconfig': 'ini', '.gitconfig': 'ini', 'cargo.lock': 'ini', jsonl: 'json',
};
/** 파일 이름으로 강조할 언어를 고른다. 모르면 null */
export function languageOf(name: string): string | null {
  const lower = name.toLowerCase();
  const extension = /\.([^.]+)$/.exec(lower)?.[1] ?? '';
  const language = LANGUAGES[lower] ?? LANGUAGES[extension] ?? extension;
  return language && hljs.getLanguage(language) ? language : null;
}

/** 파일 전체를 코드 블록 하나로 만든다. */
export function renderCode(source: string, name: string): string {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  return `<pre><code>${text && numbered(highlight(text, languageOf(name)), 1)}</code></pre>`;
}

export function codePlugin(md: MarkdownIt): void {

  md.renderer.rules.fence = (tokens, i) => {
    const token = tokens[i]!;
    const range = token.meta?.range;
    const lang = token.info.trim().split(/\s+/)[0]!.toLowerCase();
    if (lang === 'mermaid') return `<pre class="mi-mermaid" data-b="${range}">${escapeHtml(token.content)}</pre>\n`;
    const html = highlight(token.content, lang);
    return `<pre data-b="${range}"><code>${token.content ? numbered(html, token.map![0] + 2) : ''}</code></pre>\n`;
  };
  md.renderer.rules.code_block = (tokens, i) => {
    const token = tokens[i]!;
    return `<pre data-b="${token.meta?.range}"><code>${numbered(escapeHtml(token.content), token.map![0] + 1)}</code></pre>\n`;
  };
}
