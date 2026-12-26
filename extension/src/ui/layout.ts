import { type Settings, saveSettings } from '../settings.ts';
import { el } from './dom.ts';

export type Layout = { explorer: HTMLElement; main: HTMLElement; toc: HTMLElement; memos: HTMLElement; tools: HTMLElement };

function panel(key: 'explorer' | 'side', name: string, open: boolean, ...children: HTMLElement[]): HTMLElement {
  const button = el('button', { type: 'button', class: 'mi-toggle', onclick: () => {
    set(aside.classList.contains('mi-closed'));
    void saveSettings({ [key]: !aside.classList.contains('mi-closed') });
  } });
  const aside = el('aside', { class: `mi-panel mi-${key}` }, button, el('div', { class: 'mi-panel-body' }, ...children));
  const set = (visible: boolean) => {
    aside.classList.toggle('mi-closed', !visible);
    button.setAttribute('aria-label', `${name} ${visible ? '접기' : '펼치기'}`);
    button.title = button.getAttribute('aria-label')!;
    button.textContent = (key === 'explorer') === visible ? '‹' : '›';
  };
  set(open);
  return aside;
}

/** 페이지를 탐색기, 본문, 목차와 메모로 나눈다. */
export function createLayout(settings: Settings): Layout {
  const explorer = el('nav', { 'aria-label': '폴더 탐색기' });
  const toc = el('nav', { 'aria-label': '목차' });
  const memos = el('section', { 'aria-label': '메모' });
  const tools = el('div', { class: 'mi-tools' });
  const main = el('main');
  document.body.replaceChildren(
    panel('explorer', '탐색기', settings.explorer, explorer),
    main,
    panel('side', '목차', settings.side, tools, toc, memos),
  );
  return { explorer, main, toc, memos, tools };
}
