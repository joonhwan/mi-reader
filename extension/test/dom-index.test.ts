import { expect, test, vi } from 'vitest';
import { indexDom } from '../src/dom-index.ts';
import { buildDoc, freshDoc } from '../src/doc.ts';

function setup(md: string) {
  const doc = buildDoc('file:///D:/a.md', md);
  document.body.replaceChildren(document.adoptNode(doc.body));
  return doc;
}
/** from 이 든 글자부터 to 가 든 글자까지 */
function range(from: string, to = from): Range {
  const find = (word: string): [Text, number] => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode() as Text | null);) if (node.data.includes(word)) return [node, node.data.indexOf(word)];
    throw new Error(word);
  };
  const r = document.createRange();
  r.setStart(...find(from));
  const [node, offset] = find(to);
  r.setEnd(node, offset + to.length);
  return r;
}

test('선택 → 구간 → 범위로 되돌아온다', () => {
  const { dom } = setup('# 제목\n\n앞 **굵게** `코드` 뒤\n\n| 가 | 나 |\n|---|---|\n| 다 | 라 |\n');
  const span = dom.spanOf(range('굵게', '다'))!;
  expect(dom.index.text.slice(span.start, span.end)).toBe('굵게 코드 뒤 가 나 다');
  expect(dom.index.linesOf(span)).toEqual([3, 7]);
  expect(dom.rangesOf(span).map(String).join('').replace(/\s/g, '')).toBe('굵게코드뒤가나다');
});
test('공백만 선택하면 null', () => {
  const { dom } = setup('가 나\n');
  const r = range('가 나');
  r.setStart(r.startContainer, 1);
  r.setEnd(r.startContainer, 2);
  expect(dom.spanOf(r)).toBeNull();
});
test('HTML 블록은 블록 전체의 줄 범위', () => {
  const { dom } = setup('- 가\n\n  <div>\n  나\n  </div>\n\n- 다\n');
  expect(dom.index.linesOf(dom.spanOf(range('나'))!)).toEqual([3, 5]);
  expect(dom.index.linesOf(dom.spanOf(range('다'))!)).toEqual([7, 7]);
});
test('<br> 로 나뉜 글자는 붙지 않는다', () => expect(setup('<div>가<br>나</div>\n').dom.index.text).toBe('가 나'));

test('그림으로 바꾼 자리를 선택하면 블록 전체다', () => {
  const { dom } = setup('앞\n\n```mermaid\nflowchart LR\n  A-->B\n```\n\n뒤\n');
  const pre = document.querySelector('.mi-mermaid')!;
  const figure = document.createElement('figure');
  figure.innerHTML = '<svg><text>A글자</text></svg>';
  pre.replaceWith(figure);
  dom.alias(pre, figure);
  const span = dom.spanOf(range('A글자'))!;
  expect(dom.index.text.slice(span.start, span.end)).toBe('flowchart LR A-->B');
  expect(dom.index.linesOf(span)).toEqual([3, 6]);
  expect(dom.rangesOf(span).map(String)).toEqual(['A글자']);
  expect(dom.index.linesOf(dom.spanOf(range('앞', '뒤'))!)).toEqual([1, 8]);
  // 세 번 클릭처럼 끝점이 그림의 맨 앞에 걸치기만 하면 넣지 않는다
  const touch = range('앞');
  touch.setEnd(figure, 0);
  expect(dom.index.linesOf(dom.spanOf(touch)!)).toEqual([1, 1]);
});

test('원문이 같으면 같은 문서를, 다르면 새 문서를 돌려준다', async () => {
  let text = '가\n';
  vi.stubGlobal('chrome', { runtime: { sendMessage: async () => ({ ok: true, text }) } });
  const doc = buildDoc('file:///D:/a.md', text);
  expect(await freshDoc(doc)).toBe(doc);
  text = '나\n';
  const next = await freshDoc(doc);
  expect(next.dom.index.text).toBe('나');
  expect(next.version).not.toBe(doc.version);
  expect(buildDoc(doc.url, '가\n').version).toBe(doc.version);
});
test('제목과 색인을 함께 만든다', () => {
  const root = document.createElement('div');
  root.innerHTML = '<p data-b="1-1"><span data-l="1">가</span></p>';
  const headings = [{ level: 1, text: '가', slug: '가', line: 1 }];
  expect(indexDom(root, headings).index.headings).toBe(headings);
});
test('빈 줄이 든 HTML 표의 칸도 제 줄을 안다', () => {
  const { dom } = setup('<table>\n\n<tr><td>첫째</td></tr>\n\n<tr>\n\n<td>둘째</td>\n\n</tr>\n\n</table>\n\n<!-- 주석 -->\n\n뒤\n');
  expect(dom.index.linesOf(dom.spanOf(range('첫째'))!)).toEqual([3, 3]);
  expect(dom.index.linesOf(dom.spanOf(range('둘째'))!)).toEqual([7, 7]);
  expect(dom.index.linesOf(dom.spanOf(range('뒤'))!)).toEqual([15, 15]);
});
