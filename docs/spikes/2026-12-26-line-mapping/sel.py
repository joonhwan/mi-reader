"""python sel.py <markdown-it 이 든 node_modules> <chrome.exe>: 줄마다 다른 낱말을 넣은 문서에서 마우스로 선택해 줄 번호를 비교한다."""
import sys, pathlib, json
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
here = pathlib.Path(__file__).parent; nm = pathlib.Path(sys.argv[1])
SRC = '''---
title: w2
---
# 제목 w4

첫 줄 w6 이고
둘째 줄 **굵게 w7** 이고
셋째 줄 `코드 w8` 끝

- 항목 w10
  이어진 줄 w11
  - 안쪽 [링크 w12](http://x.y/w99)
- [ ] 할 일 w13

| 칸 | 값 w15 |
|---|---|
| 가 | 나 w17 |
| 다 | 라 w18 |

> 인용 w20
> 이어짐 w21

```js
const w24 = 1;

const w26 = 2;
```

<details><summary>접기 w29</summary>

안쪽 문단 w31

</details>

같은 말
같은 말 w36
같은 말
'''
JS = '''(src) => { const md = markdownit({html:true,linkify:true}).use(srcLines.plugin); document.body.innerHTML = md.render(srcLines.prepare(src)); }'''
GET = '() => srcLines.selectionLines(getSelection().getRangeAt(0))'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=sys.argv[2]); pg = b.new_page(); print('chrome', b.version)
    dist = next(nm.glob('markdown-it/dist/**/*.min.js'))
    pg.add_script_tag(path=str(dist)); pg.add_script_tag(path=str(here/'lines.js'))
    pg.evaluate("s=>{const e=document.createElement('style');e.textContent=s;document.head.append(e)}", 'body{font:16px/1.6 sans-serif;width:700px} details{display:block}')
    ok = bad = 0
    def check(name, want):
        global ok, bad
        got = pg.evaluate(GET); good = got == want; ok += good; bad += not good
        if not good: print('  틀림', name, '기대', want, '결과', got, repr(pg.evaluate('()=>getSelection().toString()')))
    for eol in ('\n', '\r\n'):
        pg.evaluate(JS, ('\ufeff' if eol != '\n' else '') + SRC.replace('\n', eol)); pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        POS = '''w => { const t=document.createTreeWalker(document.body,4); for(let n;n=t.nextNode();){const i=n.data.search(new RegExp(w+'(?!\\\\d)')); if(i>=0){const r=document.createRange(); r.setStart(n,i); r.setEnd(n,i+w.length); const q=r.getBoundingClientRect(); return [q.left,q.right,(q.top+q.bottom)/2];}} }'''
        ws = [4,6,7,8,10,11,12,13,15,17,18,20,21,24,26,29,31,36]
        at = {n: pg.evaluate(POS, f'w{n}') for n in ws}
        def drag(a, z):
            pg.evaluate('getSelection().removeAllRanges()')
            pg.mouse.move(at[a][0]+1, at[a][2]); pg.mouse.down(); pg.mouse.move(at[z][1]-1, at[z][2], steps=4); pg.mouse.up()
        for n in ws:
            if n not in (12, 29):  # 링크는 이동하고 summary 는 접힌다
                pg.mouse.dblclick((at[n][0]+at[n][1])/2, at[n][2]); check(f'두 번 클릭 w{n}', [n, n])
        for a, z in ((6,8),(7,12),(10,13),(15,18),(20,26),(8,31),(4,36),(24,26)):
            drag(a, z); check(f'끌기 w{a}-w{z}', [a, z])
        pg.mouse.click((at[4][0]+at[4][1])/2, at[4][2], click_count=3); check('세 번 클릭 제목', [4, 4])
        pg.mouse.click((at[6][0]+at[6][1])/2, at[6][2], click_count=3); check('세 번 클릭 문단', [6, 8])
        pg.mouse.click((at[18][0]+at[18][1])/2, at[18][2], click_count=3); check('세 번 클릭 표 칸', [18, 18])
    print('맞음', ok, '틀림', bad); b.close()
