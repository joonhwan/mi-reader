import DOMPurify from 'dompurify';
import GithubSlugger from 'github-slugger';
import markdownit from 'markdown-it';
import type { Heading } from '../types.ts';
import { codePlugin } from './code.ts';
import { gfmPlugin } from './gfm.ts';
import { LINE_MARK, linesPlugin } from './lines.ts';

const md = markdownit({ html: true, linkify: true }).use(linesPlugin).use(codePlugin).use(gfmPlugin);

/** 줄바꿈을 맞추고, 앞머리(frontmatter)는 줄 수를 지킨 채 비운다. `#` 설명 줄을 빼고 첫 줄이 `이름:` 꼴이어야 앞머리로 본다. */
function prepare(source: string): string {
  return source
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/^---[ \t]*\n(?=(?:#.*\n)*[^\s:#]+[ \t]*:|---)(?:[^]*?\n)?---[ \t]*(?=\n|$)/, front => front.replace(/[^\n]/g, ''));
}

// 줄 범위를 적은 주석만 남긴다.
DOMPurify.addHook('uponSanitizeElement', node => {
  if (node.nodeType === Node.COMMENT_NODE && !node.nodeValue!.startsWith(LINE_MARK)) node.nodeValue = '';
});

/**
 * md 를 정리된 HTML 로 바꾼다. 글자 조각에는 `data-l="줄"`, 블록에는 `data-b="시작-끝"` 이 붙는다.
 * HTML 블록은 앞에 둔 주석 `<!--mi:시작-끝-->` 으로 안다.
 * 제목의 주소는 id 가 아니라 `data-slug` 다. DOMPurify 는 `title` 처럼 DOM 속성과 겹치는 id 를 지운다.
 */
export function renderMarkdown(source: string): { html: string; headings: Heading[] } {
  const tokens = md.parse(prepare(source), {});
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  tokens.forEach((token, i) => {
    if (token.type !== 'heading_open') return;
    const text = tokens[i + 1]!.children!
      .map(child => (child.type === 'softbreak' || child.type === 'hardbreak' ? ' '
        : child.type === 'text' || child.type === 'code_inline' ? child.content : ''))
      .join('').trim();
    const slug = slugger.slug(text);
    token.attrSet('data-slug', slug);
    headings.push({ level: Number(token.tag.slice(1)), text, slug, line: token.map![0] + 1 });
  });
  const html = DOMPurify.sanitize(md.renderer.render(tokens, md.options, {}), {
    ADD_TAGS: ['#comment'], FORBID_TAGS: ['style', 'form', 'iframe'], FORBID_ATTR: ['style'],
  });
  return { html, headings };
}
