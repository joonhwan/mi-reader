chrome.runtime.onMessage.addListener((m, s, cb) => {
  fetch(m.url).then(async r => cb({ ok: true, status: r.status, type: r.headers.get('content-type'), lm: r.headers.get('last-modified'), text: await r.text() }))
    .catch(e => cb({ ok: false, err: String(e) })); return true; });
