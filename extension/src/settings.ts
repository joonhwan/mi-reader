export type ThemeSetting = 'system' | 'light' | 'dark';
/** 주소로 찾아간 줄에 칠하는 색. 선택(파랑)이나 메모(노랑)와 헷갈리는 색은 넣지 않는다. 색 값은 style.css 의 --target-* 다. */
export const TARGETS = { green: '초록', orange: '주황', pink: '분홍', purple: '보라' };
export type TargetColor = keyof typeof TARGETS;
/** explorer, side, memos 는 펼쳐 두었는지를 뜻한다. */
export type Settings = { theme: ThemeSetting; target: TargetColor; explorer: boolean; side: boolean; memos: boolean };

const KEY = 'ui';
const DEFAULTS: Settings = { theme: 'system', target: 'green', explorer: true, side: true, memos: false };

export async function loadSettings(): Promise<Settings> {
  const stored = await chrome.storage.local.get(KEY);
  return { ...DEFAULTS, ...(stored[KEY] as Partial<Settings> | undefined) };
}

export async function saveSettings(change: Partial<Settings>): Promise<void> {
  await chrome.storage.local.set({ [KEY]: { ...(await loadSettings()), ...change } });
}
