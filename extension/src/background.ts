import { type Reply, type Request, decodeText } from './files.ts';

/** 이보다 큰 텍스트 파일은 그리는 데 몇 초씩 걸려 Chrome 의 원래 화면을 둔다. */
const CODE_MAX = 1024 * 1024;

async function isLarge(response: Response): Promise<boolean> {
  let size = 0;
  const reader = response.body!.getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.length;
    if (size > CODE_MAX) {
      await reader.cancel();
      return true;
    }
  }
  return false;
}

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
  if (request.type === 'code') {
    if (tabId === undefined) throw new Error('탭이 없습니다');
    if (await isLarge(response)) return '';
    await chrome.scripting.insertCSS({ target: { tabId }, files: ['style.css'] });
    await chrome.scripting.executeScript({ target: { tabId }, files: ['main.js'] });
    return '';
  }
  return decodeText(new Uint8Array(await response.arrayBuffer()));
}

chrome.runtime.onMessage.addListener((request: Request, sender, reply: (r: Reply) => void) => {
  handle(request, sender.tab?.id).then(
    text => reply({ ok: true, text }),
    error => reply({ ok: false, error: String(error) }),
  );
  return true;
});
