const get = url => new Promise(r => chrome.runtime.sendMessage({ url }, r));
(async () => {
  const out = { hash: location.hash, type: document.contentType, secure: isSecureContext, rawLen: document.body.innerText.length };
  const dir = new URL('.', location.href).href, up = n => new URL('../'.repeat(n), dir).href;
  const list = async u => { const r = await get(u); return r.ok ? [...r.text.matchAll(/addRow\((.*?)\);/g)].map(m => JSON.parse('[' + m[1] + ']').slice(0, 3)) : r.err; };
  out.dirHere = await list(dir); out.docs = await list(up(1)); out.root = await list(up(2));
  out.head = []; for (const n of [0, 1, 2]) { const r = await get(up(n) + '.git/HEAD'); out.head.push(r.ok ? r.text.trim() : r.err); }
  const self = await get(location.href); out.self = [self.ok, self.lm, self.text?.length];
  const b = document.createElement('button'); b.id = 'copy'; b.textContent = 'copy'; b.style.cssText = 'position:fixed;top:0;right:0';
  b.onclick = async () => { try { await navigator.clipboard.writeText('docs/설계 문서/design.md:5'); b.dataset.r = 'ok'; } catch (e) { b.dataset.r = String(e); } };
  document.body.append(b);
  const p = document.createElement('pre'); p.id = 'probe'; p.textContent = JSON.stringify(out); document.body.append(p);
})();
