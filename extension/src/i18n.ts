import type { Margin, TargetColor, ThemeSetting } from './settings.ts';

export const LANGUAGES = { ko: '한국어', en: 'English' };
export type Language = keyof typeof LANGUAGES;

const ko = {
  // 위치 복사와 메모
  copy: '복사', copyAll: '모두 복사', undo: '되돌리기', save: '저장', cancel: '취소', remove: '삭제',
  note: '메모', notePlaceholder: '메모 (비워 두면 위치만 남깁니다)',
  noteCount: (count: number) => `메모 ${count}개`,
  noteNumber: (number: number) => `메모 ${number}`,
  noNotes: '본문을 선택하고 메모를 누르면 여기에 모입니다.',
  lost: '위치를 잃음',
  lostRef: (line: number) => `위치를 잃음, 전에는 ${line}번째 줄`,
  copied: '복사했습니다',
  copiedNotes: (count: number) => `메모 ${count}개를 복사했습니다`,
  copyFailed: '복사하지 못했습니다', saveFailed: '메모를 저장하지 못했습니다', undoFailed: '되돌리지 못했습니다',
  moved: '문서가 바뀌어 위치를 찾지 못했습니다',
  // 문서
  updated: '확장이 갱신됐습니다. 페이지를 새로 고치세요.',
  fileMissing: '파일을 찾을 수 없습니다. 마지막으로 읽은 내용을 보여 줍니다.',
  diagramFailed: (reason: string) => `그림을 그리지 못했습니다: ${reason}`,
  noTitle: '(제목 없음)',
  enlarge: '그림 크게 보기', enlarged: '크게 본 그림', close: '닫기',
  // 패널
  explorer: '탐색기', outline: '목차', fileExplorer: '폴더 탐색기',
  collapse: (panel: string) => `${panel} 접기`,
  expand: (panel: string) => `${panel} 펼치기`,
  widthOf: (panel: string) => `${panel} 너비`,
  resizeHint: '끌어서 너비 조절, 두 번 눌러 처음 너비로',
  shownFiles: '보일 파일', docsOnly: '문서만', allFiles: '모든 파일',
  folderFailed: '폴더를 읽지 못했습니다',
  cannotOpen: (name: string) => `${name}: Chrome 에서 볼 수 없는 파일`,
  // 도구
  help: '도움말', helpTitle: 'mi-reader 도움말', settings: '설정',
  theme: (name: string) => `테마: ${name}`,
  themes: { system: '시스템', light: '밝게', dark: '어둡게' } as Record<ThemeSetting, string>,
  scale: '본문 글자 크기', scaleHint: '브라우저의 확대/축소에 곱해집니다.',
  margin: '본문 좌우 여백', marginHint: '창이 좁으면 여백부터 줄어듭니다.',
  margins: { wide: '넓게', normal: '보통', narrow: '좁게', min: '최소' } as Record<Margin, string>,
  target: '찾아간 줄의 강조색', targetHint: '#L42 처럼 줄 번호가 붙은 주소를 열 때 잠깐 칠하는 색입니다.',
  targets: { green: '초록', orange: '주황', pink: '분홍', purple: '보라' } as Record<TargetColor, string>,
  languageHint: '바꾸면 페이지를 새로 고칩니다.',
};

const en: typeof ko = {
  copy: 'Copy', copyAll: 'Copy all', undo: 'Undo', save: 'Save', cancel: 'Cancel', remove: 'Delete',
  note: 'Note', notePlaceholder: 'Note (leave empty to keep just the location)',
  noteCount: count => (count === 1 ? '1 note' : `${count} notes`),
  noteNumber: number => `Note ${number}`,
  noNotes: 'Select some text and click Note to collect notes here.',
  lost: 'Location lost',
  lostRef: line => `location lost, was line ${line}`,
  copied: 'Copied',
  copiedNotes: count => (count === 1 ? 'Copied 1 note' : `Copied ${count} notes`),
  copyFailed: "Couldn't copy", saveFailed: "Couldn't save the note", undoFailed: "Couldn't undo",
  moved: "The document changed and the location can't be found",
  updated: 'The extension was updated. Reload the page.',
  fileMissing: "Can't find the file. Showing the last version read.",
  diagramFailed: reason => `Couldn't draw the diagram: ${reason}`,
  noTitle: '(Untitled)',
  enlarge: 'Enlarge diagram', enlarged: 'Enlarged picture', close: 'Close',
  explorer: 'Explorer', outline: 'Outline', fileExplorer: 'File explorer',
  collapse: panel => `Collapse ${panel.toLowerCase()}`,
  expand: panel => `Expand ${panel.toLowerCase()}`,
  widthOf: panel => `${panel} width`,
  resizeHint: 'Drag to resize, double-click to reset',
  shownFiles: 'Files to show', docsOnly: 'Docs only', allFiles: 'All files',
  folderFailed: "Couldn't read the folder",
  cannotOpen: name => `${name}: Chrome can't display this file`,
  help: 'Help', helpTitle: 'mi-reader Help', settings: 'Settings',
  theme: name => `Theme: ${name}`,
  themes: { system: 'System', light: 'Light', dark: 'Dark' },
  scale: 'Text size', scaleHint: "Applied on top of the browser's zoom.",
  margin: 'Side margins', marginHint: 'Margins shrink first when the window is narrow.',
  margins: { wide: 'Wide', normal: 'Normal', narrow: 'Narrow', min: 'Min' },
  target: 'Highlight color', targetHint: 'Marks the line for a moment when you open an address ending in a line number, such as #L42.',
  targets: { green: 'Green', orange: 'Orange', pink: 'Pink', purple: 'Purple' },
  languageHint: 'The page reloads when you change this.',
};

/** 지금 언어의 문구. setLanguage 뒤에 바뀌므로 모듈을 읽을 때 값을 꺼내 두지 않는다. */
export let t = ko;

/** 화면을 만들기 전에 부른다. 문서의 언어는 우리가 모르므로 `<html lang>` 은 건드리지 않는다. */
export function setLanguage(language: Language): void {
  t = { ko, en }[language];
  document.documentElement.dataset.ui = language; // style.css 의 알림 상자 이름이 따른다
}

/** Chrome 의 화면 언어. 따로 바꾸지 않았으면 Windows 의 언어와 같다. */
export const systemLanguage = (): Language => (/^ko\b/i.test(chrome.i18n.getUILanguage()) ? 'ko' : 'en');
