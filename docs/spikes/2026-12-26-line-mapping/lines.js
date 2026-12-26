// 시제품: 렌더링한 글자마다 원문 줄 번호를 붙이고(data-l), 선택 영역을 줄 범위로 바꾼다.
(root => {
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const span = (line, html) => `<span data-l="${line}">${html}</span>`;
  function plugin(md) {
    md.core.ruler.push('src_lines', state => {
      const src = state.src.split('\n'), stack = [];
      for (const t of state.tokens) {
        if (t.nesting === 1) stack.push(t);
        else if (t.nesting === -1) stack.pop();
        if (t.map && t.nesting === 1) t.attrSet('data-b', String(t.map[0] + 1));
        if (t.type !== 'inline') continue;
        // 표의 칸에는 map 이 없을 수 있어 바깥 토큰에서 빌린다.
        const map = t.map || [...stack].reverse().find(x => x.map)?.map;
        const flat = t.content.replace(/\n/g, ' ');
        const lineAt = i => map[0] + 1 + (t.content.slice(0, i).match(/\n/g) || []).length;
        let cur = 0;
        for (const c of t.children) {
          if (c.type === 'softbreak' || c.type === 'hardbreak') { const n = t.content.indexOf('\n', cur); if (n >= 0) cur = n + 1; c.meta = { line: lineAt(cur) }; continue; }
          const needle = c.type === 'image' ? '![' : c.content;
          if (!needle) continue;
          const at = flat.indexOf(needle, cur);
          if (at >= 0) { c.meta = { line: lineAt(at), raw: t.content.slice(at, at + needle.length) }; cur = at + needle.length; }
          else c.meta = { line: lineAt(cur) };
        }
      }
    });
    md.renderer.rules.text = (ts, i) => ts[i].content ? span(ts[i].meta?.line ?? '', esc(ts[i].content)) : '';
    md.renderer.rules.code_inline = (ts, i) => {
      // 인라인 코드는 두 줄에 걸칠 수 있다. 원문에서 줄이 바뀌는 자리마다 나눈다.
      const { line, raw = ts[i].content } = ts[i].meta, parts = raw.split('\n');
      return `<code>${parts.map((s, k) => span(line + k, esc(s) + (k < parts.length - 1 ? ' ' : ''))).join('')}</code>`;
    };
    const lines = (t, first) => t.content.replace(/\n$/, '').split('\n').map((s, k) => span(first + k, esc(s) + '\n')).join('');
    md.renderer.rules.fence = (ts, i) => `<pre data-b="${ts[i].map[0] + 1}"><code>${lines(ts[i], ts[i].map[0] + 2)}</code></pre>`;
    md.renderer.rules.code_block = (ts, i) => `<pre data-b="${ts[i].map[0] + 1}"><code>${lines(ts[i], ts[i].map[0] + 1)}</code></pre>`;
  }
  // 앞머리(frontmatter)는 줄 수를 지킨 채 비운다.
  const prepare = s => s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/^---\n[\s\S]*?\n---(?=\n|$)/, m => m.replace(/[^\n]/g, ''));

  // 선택 영역에 실제로 걸린 글자만 본다. 세 번 클릭하면 끝점이 다음 블록 0번째 글자로 가기 때문이다.
  function selectionLines(range) {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), hit = [];
    for (let n; (n = w.nextNode());) {
      if (!range.intersectsNode(n)) continue;
      const a = n === range.startContainer ? range.startOffset : 0, b = n === range.endContainer ? range.endOffset : n.length;
      if (!n.data.slice(a, b).trim()) continue;
      const e = n.parentElement.closest('[data-l],[data-b]');
      if (e) hit.push(+(e.dataset.l || e.dataset.b));
    }
    return hit.length ? [Math.min(...hit), Math.max(...hit)] : null;
  }
  root.srcLines = { plugin, prepare, selectionLines };
})(globalThis);
