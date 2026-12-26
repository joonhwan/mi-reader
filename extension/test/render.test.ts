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
  expect(renderMarkdown('가\n\n<div>\n나\n</div>\n').html).toContain('data-b="3-5"');
  expect(renderMarkdown('가\n\n<div>\n나\n</div>\n\n다\n').html).toContain('data-b="3-5"');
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
