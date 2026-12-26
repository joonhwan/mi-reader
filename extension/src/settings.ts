import { type Language, systemLanguage } from './i18n.ts';

export type ThemeSetting = 'system' | 'light' | 'dark';
/** 주소로 찾아간 줄에 칠하는 색. 선택(파랑)이나 메모(노랑)와 헷갈리는 색은 넣지 않는다. 색 값은 style.css 의 --target-* 다. */
export type TargetColor = 'green' | 'orange' | 'pink' | 'purple';
/** 본문의 좌우 여백. 실제로는 본문의 최대 너비를 정하고 남는 자리가 여백이 된다. 너비는 style.css 의 --measure-* 다. */
export type Margin = 'wide' | 'normal' | 'narrow' | 'min';
/**
 * scale 은 본문 글자 크기(%)다. 브라우저의 확대/축소에 곱해진다. explorer, side, memos 는 펼쳐 두었는지를, *Width 는 패널의 너비(px)를,
 * allFiles 는 탐색기에 모든 파일을 보일지를 뜻한다.
 */
export type Settings = {
  language: Language;
  theme: ThemeSetting; target: TargetColor; scale: number; margin: Margin;
  explorer: boolean; side: boolean; memos: boolean; explorerWidth: number; sideWidth: number; allFiles: boolean;
};

const KEY = 'ui';
/** language 는 Chrome 의 화면 언어를 따르므로 여기에 없다. */
export const DEFAULTS: Omit<Settings, 'language'> = {
  theme: 'system', target: 'green', scale: 100, margin: 'normal',
  explorer: true, side: true, memos: false, explorerWidth: 270, sideWidth: 270, allFiles: true,
};

/** 사용자가 바꾼 값만 저장한다. 기본값까지 저장하면 나중에 기본값을 바꿔도 따라오지 않는다. */
const loadChanged = async () => (await chrome.storage.local.get(KEY))[KEY] as Partial<Settings> | undefined;

export async function loadSettings(): Promise<Settings> {
  return { ...DEFAULTS, language: systemLanguage(), ...(await loadChanged()) };
}

export async function saveSettings(change: Partial<Settings>): Promise<void> {
  await chrome.storage.local.set({ [KEY]: { ...(await loadChanged()), ...change } });
}
