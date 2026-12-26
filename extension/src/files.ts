/** content script 와 서비스 워커가 주고받는 요청. */
export type Request = { type: 'read'; url: string } | { type: 'mermaid' } | { type: 'code'; url: string } | { type: 'help' };
export type Reply = { ok: true; text: string } | { ok: false; error: string };

export class FileReadError extends Error {}

/** UTF-8 로 읽고, 올바른 UTF-8 이 아니면 CP949 로 읽는다. 웹 표준의 euc-kr 은 CP949 까지 포함한다. */
export function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('euc-kr').decode(bytes);
  }
}

async function ask(request: Request): Promise<string> {
  const reply: Reply = await chrome.runtime.sendMessage(request);
  if (!reply.ok) throw new FileReadError(reply.error);
  return reply.text;
}

export const readText = (url: string) => ask({ type: 'read', url });
/** Chrome 이 만드는 폴더 페이지의 HTML. 주소는 `/` 로 끝나야 한다. */
export const readListing = (url: string) => ask({ type: 'read', url });
/** mermaid 를 이 페이지의 격리 영역에 넣는다. 끝나면 `globalThis.mermaid` 로 쓸 수 있다. */
export async function loadMermaid(): Promise<void> {
  await ask({ type: 'mermaid' });
}
/** 이 텍스트 파일 페이지에 뷰어를 넣는다. 너무 큰 파일이면 넣지 않는다. */
export async function showAsCode(): Promise<void> {
  await ask({ type: 'code', url: location.href });
}
/** 도움말을 새 탭에서 연다. 파일 페이지에서는 확장의 페이지를 직접 열 수 없어 서비스 워커에 맡긴다. */
export async function openHelp(): Promise<void> {
  await ask({ type: 'help' });
}
