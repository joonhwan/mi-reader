chrome.runtime.onMessage.addListener((m, sender, reply) => {
  (async () => {
    if (m.type === 'mermaid') { await chrome.scripting.executeScript({ target: { tabId: sender.tab.id }, files: ['mermaid.min.js'] }); return true; }
    return (await fetch(m.url, { cache: 'no-store' })).text();
  })().then(v => reply({ v }), e => reply({ err: String(e) }));
  return true;
});
