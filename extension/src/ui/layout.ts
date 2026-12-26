import { type Settings, saveSettings } from '../settings.ts';
import { el } from './dom.ts';
import { icon, setTabIcon } from './icons.ts';

export type Layout = { explorer: HTMLElement; main: HTMLElement; toc: HTMLElement; memos: HTMLElement; tools: HTMLElement };

/** 패널을 접고 펴는 버튼을 붙이고, 접은 상태를 기억한다. */
function foldable(aside: HTMLElement, key: 'explorer' | 'side', name: string, open: boolean): HTMLElement {
  const button = el('button', { type: 'button', class: 'mi-tool mi-toggle', onclick: () => {
    set(aside.classList.contains('mi-closed'));
    void saveSettings({ [key]: !aside.classList.contains('mi-closed') });
  } }, icon(key));
  const set = (visible: boolean) => {
    aside.classList.toggle('mi-closed', !visible);
    button.setAttribute('aria-label', `${name} ${visible ? '접기' : '펼치기'}`);
    button.title = button.getAttribute('aria-label')!;
  };
  set(open);
  return button;
}

const createToc = () => el('nav', { class: 'mi-toc', 'aria-label': '목차' });
/** 로고와 이름, 그리고 테마, 설정, 도움말 버튼이 들어갈 자리 */
function createHead(tools: HTMLElement): HTMLElement {
  setTabIcon();
  return el('header', { class: 'mi-head' }, el('div', { class: 'mi-brand' }, icon('logo'), el('span', {}, 'mi-reader')), tools);
}

/** 페이지를 탐색기, 본문, 메모와 목차로 나눈다. */
export function createLayout(settings: Settings): Layout {
  const explorer = el('nav', { 'aria-label': '폴더 탐색기' });
  const toc = createToc();
  const memos = el('section', { class: `mi-memos${settings.memos ? ' mi-open' : ''}`, 'aria-label': '메모' });
  const tools = el('div', { class: 'mi-tools' });
  const main = el('main');
  const head = createHead(tools);
  const left = el('aside', { class: 'mi-panel mi-explorer' }, head, el('div', { class: 'mi-panel-body' }, explorer));
  head.append(foldable(left, 'explorer', '탐색기', settings.explorer));
  const right = el('aside', { class: 'mi-panel mi-side' }, memos, el('div', { class: 'mi-panel-body' }, toc));
  right.prepend(foldable(right, 'side', '목차', settings.side));
  document.body.replaceChildren(left, main, right);
  return { explorer, main, toc, memos, tools };
}

/** 도움말은 저장소의 문서가 아니라서 탐색기 자리에 목차를 둔다. */
export function createHelpLayout(): Pick<Layout, 'main' | 'toc' | 'tools'> {
  const toc = createToc();
  const tools = el('div', { class: 'mi-tools' });
  const main = el('main');
  document.body.replaceChildren(
    el('aside', { class: 'mi-panel mi-explorer' }, createHead(tools), el('div', { class: 'mi-panel-body' }, toc)), main);
  return { main, toc, tools };
}
