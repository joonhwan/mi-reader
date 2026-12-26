import { expect, test } from 'vitest';
import { splitHighlighted } from '../src/render/code.ts';
import { renderMarkdown } from '../src/render/index.ts';

const dom = (md: string) => new DOMParser().parseFromString(renderMarkdown(md).html, 'text/html').body;
/** 낱말이 든 글자 조각에 붙은 줄 번호 */
function lineOf(body: HTMLElement, word: string): number {
  const hits = [...body.querySelectorAll<HTMLElement>('[data-l]')].filter(e => new RegExp(`${word}(?!\\d)`).test(e.textContent!));
  expect(hits, word).toHaveLength(1);
  return Number(hits[0]!.dataset.l);
}

// 낱말 `w숫자` 는 자기 줄 번호를 뜻한다.
const SRC = `---
title: x
---
# 제목 w4

첫 줄 w6 이고
**굵게 w7** 와 \`두 줄에
걸친 w8\` 코드

- [ ] 할 일 w10
  이어진 줄 w11

| 칸 | 값 w13 |
|---|---|
| 가 | 나 w15 |

> [!NOTE]
> 알림 w18

\`\`\`js
/* 주석 w21
   이어짐 w22 */
\`\`\`

    들여 쓴 w25

&nbsp;\\_w27\\_ &amp;
[링크](http://a.b/w27) w28 http://x.y/%EA%B0%80
끝 w29
`;
test.each(['\n', '\r\n'])('줄 번호 (줄바꿈 %j)', eol => {
  const body = dom(SRC.replaceAll('\n', eol));
  for (const n of [4, 6, 7, 8, 10, 11, 13, 15, 18, 21, 22, 25, 27, 28, 29]) expect(lineOf(body, `w${n}`)).toBe(n);
  expect(body.textContent).not.toContain('title: x');
});
test('앞머리가 닫히지 않으면 본문으로 본다', () => expect(dom('---\n가\n').textContent).toContain('가'));
test('가로줄로 시작한 문서의 본문을 앞머리로 보지 않는다', () =>
  expect(dom('---\n\n가\n\n---\n나\n').textContent).toContain('가'));

test('위험한 HTML 을 지운다', () => {
  const { html } = renderMarkdown('<img src=x onerror=alert(1)><script>1</script><iframe src="//e"></iframe><style>*{}</style>\n\n<form><p style="position:fixed">가</p></form>\n');
  expect(html).not.toMatch(/onerror|<script|<iframe|<style|<form|position/);
  expect(html).toContain('가');
});
test('표 정렬을 지킨다', () => expect(dom('|가|\n|--:|\n|1|\n').querySelector('td')!.align).toBe('right'));
test('HTML 블록의 줄 범위', () => {
  expect(renderMarkdown('가\n\n<div>\n나\n</div>\n').html).toContain('<!--mi:3-5-->');
  expect(renderMarkdown('가\n\n<div>\n나\n</div>\n\n다\n').html).toContain('<!--mi:3-5-->');
});

test('제목', () => expect(renderMarkdown('# 3.2 재시도 `정책`\n\n# 같음\n# 같음\n\n두 줄\n제목\n===\n').headings).toEqual([
  { level: 1, text: '3.2 재시도 정책', slug: '32-재시도-정책', line: 1 },
  { level: 1, text: '같음', slug: '같음', line: 3 },
  { level: 1, text: '같음', slug: '같음-1', line: 4 },
  { level: 1, text: '두 줄 제목', slug: '두-줄-제목', line: 6 },
]));
test('제목 이름이 DOM 속성과 겹쳐도 주소를 잃지 않는다', () => {
  const slugs = [...dom('# Title\n# Body\n# Images\n').querySelectorAll<HTMLElement>('h1')].map(h => h.dataset.slug);
  expect(slugs).toEqual(['title', 'body', 'images']);
});
test('빈 문서', () => expect(renderMarkdown('')).toEqual({ html: '', headings: [] }));

test.each(['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION'])('알림 상자 %s', kind => {
  const body = dom(`> [!${kind}]\n> 내용\n`);
  expect(body.querySelector(`blockquote.mi-alert-${kind.toLowerCase()}`)!.textContent!.trim()).toBe('내용');
});
test('알림 상자 표시만 있는 문단은 없어진다', () => {
  const quote = dom('> [!NOTE]\n>\n> 내용\n').querySelector('blockquote')!;
  expect(quote.querySelectorAll('p')).toHaveLength(1);
});
test('보통 인용은 그대로', () => {
  expect(dom('> [!기타]\n> 내용\n').querySelector('.mi-alert')).toBeNull();
  expect(dom('> 가 [!NOTE]\n').querySelector('.mi-alert')).toBeNull();
});
test('체크리스트', () => {
  const boxes = [...dom('- [ ] 가\n- [x] 나\n- [X] 다\n- [y] 라\n').querySelectorAll('input')];
  expect(boxes.map(b => [b.type, b.checked, b.disabled])).toEqual([['checkbox', false, true], ['checkbox', true, true], ['checkbox', true, true]]);
  expect(dom('- [ ] 가\n').querySelector('li')!.textContent!.trim()).toBe('가');
});
test('mermaid 는 원문을 남긴다', () => {
  const pre = dom('가\n\n```mermaid\nflowchart LR\n  A-->B\n```\n').querySelector<HTMLElement>('pre.mi-mermaid')!;
  expect(pre.textContent).toBe('flowchart LR\n  A-->B\n');
  expect(pre.dataset.b).toBe('3-6');
});
test('코드 강조', () => {
  expect(dom('```js\nconst a = 1;\n```\n').querySelector('.hljs-keyword')!.textContent).toBe('const');
  expect(dom('```모름\n<b>\n```\n').querySelector('code')!.textContent).toBe('<b>\n');
});
test('여러 줄에 걸친 강조를 줄마다 나눈다', () =>
  expect(splitHighlighted('<span class="a">1<span class="b">2\n3</span></span>4\n')).toEqual([
    '<span class="a">1<span class="b">2</span></span>',
    '<span class="a"><span class="b">3</span></span>4',
  ]));

test('원문과 표기가 다른 글자가 있어도 다음 줄의 비슷한 글자로 건너뛰지 않는다', () => {
  let body = dom('앞\n\n저장\\_경로 는 필수다 w3\n저장_경로 는 필수다 w4\n끝 w5\n');
  for (const n of [3, 4, 5]) expect(lineOf(body, `w${n}`)).toBe(n);
  body = dom('**입력** &amp; **출력w1**\n**저장** & **복구w2**\n끝 w3\n');
  for (const n of [1, 2, 3]) expect(lineOf(body, `w${n}`)).toBe(n);
});
test('줄을 넘는 링크 주소와 태그 뒤의 줄 번호', () => {
  const body = dom('[가](http://a.b\n"제목") w2 http://c.d/url\n<span\ntitle="x">나 w4</span> ![그\n림](x.png) w5\n끝 w6\n');
  for (const n of [2, 4, 5, 6]) expect(lineOf(body, `w${n}`)).toBe(n);
  expect(lineOf(body, 'c.d/url')).toBe(2);
});
test('제목 앞의 가로줄은 앞머리가 아니다', () => {
  expect(dom('---\n# 제목\n\n본문\n\n---\n끝\n').textContent).toContain('본문');
  expect(dom('---\n# 설명\ntitle: x\n---\n끝\n').textContent).not.toContain('title');
});
test('빈 줄이 없는 긴 글도 금방 그린다', () => {
  const source = Array.from({ length: 6000 }, (_, i) => `2026-12-26 INFO **단계** ${i} \`완료\``).join('\n');
  const began = performance.now();
  renderMarkdown(source);
  expect(performance.now() - began).toBeLessThan(4000);
});
test('참조 정의 아래 글의 줄 번호', () => expect(lineOf(dom('[a]: http://x.y\n뒤 w2\n[a] w3\n'), 'w2')).toBe(2));
test('문서에 있던 주석의 내용은 버린다', () =>
  expect(renderMarkdown('가 <!-- 비밀 --> 나\n\n<!-- 비밀 <img src=x onerror=alert(1)> -->\n').html).not.toMatch(/비밀|onerror/));
