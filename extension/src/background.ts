import { type Reply, type Request, decodeText } from './files.ts';

async function handle(request: Request, tabId: number | undefined): Promise<string> {
  if (request.type === 'mermaid') {
    if (tabId === undefined) throw new Error('탭이 없습니다');
    await chrome.scripting.executeScript({ target: { tabId }, files: ['mermaid.min.js'] });
    return '';
  }
  if (request.type === 'help') {
    await chrome.tabs.create({ url: chrome.runtime.getURL('help.html') });
    return '';
  }
  if (!request.url.startsWith('file:///')) throw new Error('로컬 파일만 읽습니다');
  const response = await fetch(request.url, { cache: 'no-store' });
  return decodeText(new Uint8Array(await response.arrayBuffer()));
}

chrome.runtime.onMessage.addListener((request: Request, sender, reply: (r: Reply) => void) => {
  handle(request, sender.tab?.id).then(
    text => reply({ ok: true, text }),
    error => reply({ ok: false, error: String(error) }),
  );
  return true;
});
