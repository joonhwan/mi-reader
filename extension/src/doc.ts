import { type DomIndex, indexDom } from './dom-index.ts';
import { readText } from './files.ts';
import { kindOf } from './kinds.ts';
import { renderCode } from './render/code.ts';
import { renderMarkdown } from './render/index.ts';
import type { Heading } from './types.ts';

export type Doc = {
  url: string;
  source: string;
  /** 원문과 색인 만드는 방법이 모두 같을 때만 같다. */
  version: string;
  body: HTMLElement;
  headings: Heading[];
  dom: DomIndex;
};

/** 렌더링이나 색인 만드는 방법을 바꿔 구간이 달라지면 올린다. 저장된 메모가 위치를 다시 찾는다. */
const INDEX_VERSION = 2;

/** cyrb53. 문서가 바뀌었는지만 가리므로 암호용 해시일 필요가 없다. */
function hash(text: string): string {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

export function buildDoc(url: string, source: string): Doc {
  const { html, headings } = kindOf(url) === 'md'
    ? renderMarkdown(source) : { html: renderCode(source, decodeURIComponent(url.split('/').at(-1)!)), headings: [] };
  // 지금 문서에서 만들면 화면에 넣기 전에도 이미지를 불러온다.
  const body = document.implementation.createHTMLDocument('').createElement('article');
  body.id = 'mi-article';
  body.innerHTML = html;
  return { url, source, version: `${INDEX_VERSION}:${hash(source)}`, body, headings, dom: indexDom(body, headings) };
}

/** 파일을 다시 읽는다. 내용이 그대로면 shown 을 그대로 돌려준다. */
export async function freshDoc(shown: Doc): Promise<Doc> {
  const source = await readText(shown.url);
  return source === shown.source ? shown : buildDoc(shown.url, source);
}
