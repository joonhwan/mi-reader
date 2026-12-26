const ask = m => new Promise(r => chrome.runtime.sendMessage(m, r));
(async () => {
  const out = { hash: location.hash };
  document.body.innerHTML = '<p id="t" style="font:40px sans-serif">표시할 글자</p><div id="svg"></div><button id="copy">copy</button><pre id="out"></pre>';
  const show = () => { document.querySelector('#out').textContent = JSON.stringify(out); };
  try {
    const r = document.createRange(); r.selectNodeContents(document.querySelector('#t'));
    CSS.highlights.set('mi-memo', new Highlight(r)); out.highlight = CSS.highlights.size;
  } catch (e) { out.highlight = String(e); }
  try {
    const m = await ask({ type: 'mermaid' }); out.inject = m.err ?? typeof globalThis.mermaid;
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });
    const { svg } = await mermaid.render('m1', 'flowchart LR; A-->B'); document.querySelector('#svg').innerHTML = svg;
    out.mermaid = !!document.querySelector('#svg svg .node');
  } catch (e) { out.mermaid = String(e); }
  document.querySelector('#copy').onclick = async () => {
    try { const f = await ask({ type: 'read', url: location.href.split('#')[0] }); await navigator.clipboard.writeText('복사 ' + f.v.length); out.copy = 'ok'; }
    catch (e) { out.copy = String(e); }
    show();
  };
  out.done = true; show();
})();
