import { DEFAULTS, type Settings, saveSettings } from '../settings.ts';
import { el } from './dom.ts';
import { icon, setTabIcon, wordmark } from './icons.ts';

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

const MIN_WIDTH = 180;
/** 본문 쪽 경계에 끌어서 너비를 바꾸는 손잡이를 붙인다. 화살표 키로도 바뀌고, 두 번 누르면 처음 너비로 돌아간다. */
function resizable(aside: HTMLElement, key: 'explorer' | 'side', name: string, width: number): void {
  const grip = el('div', { class: 'mi-grip', role: 'separator', tabindex: '0', 'aria-orientation': 'vertical', 'aria-label': `${name} 너비`,
    'aria-valuemin': String(MIN_WIDTH), title: '끌어서 너비 조절, 두 번 눌러 처음 너비로' });
  const outward = key === 'explorer' ? 1 : -1; // 오른쪽 패널은 왼쪽으로 끌어야 넓어진다
  const show = (next: number) => {
    aside.style.setProperty('--mi-width', `${next}px`);
    grip.setAttribute('aria-valuenow', String(next));
    grip.setAttribute('aria-valuemax', String(Math.round(innerWidth * 0.4))); // style.css 의 max-width 와 같다
  };
  const resize = (next: number) => show(Math.round(Math.max(MIN_WIDTH, Math.min(innerWidth * 0.4, next))));
  const save = () => void saveSettings({ [`${key}Width`]: Number(grip.getAttribute('aria-valuenow')) });

  let drag: { x: number; width: number; moved: boolean } | null = null;
  grip.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    grip.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, width: aside.offsetWidth, moved: false };
  });
  grip.addEventListener('pointermove', event => {
    if (!drag || (!drag.moved && event.clientX === drag.x)) return;
    drag.moved = true;
    resize(drag.width + (event.clientX - drag.x) * outward);
  });
  grip.addEventListener('lostpointercapture', () => {
    if (drag?.moved) save();
    drag = null;
  });
  grip.addEventListener('dblclick', () => {
    show(DEFAULTS[`${key}Width`]);
    save();
  });
  grip.addEventListener('keydown', event => {
    const step = { ArrowLeft: -20, ArrowRight: 20 }[event.key];
    if (!step) return;
    event.preventDefault();
    resize(aside.offsetWidth + step * outward);
    save();
  });
  show(width);
  aside.append(grip);
}

/** 말줄임표로 잘린 글자에 마우스를 올리면 전체를 띄운다. 패널 너비에 따라 달라지므로 올릴 때마다 잰다. */
function showFullOnHover(aside: HTMLElement): void {
  aside.addEventListener('mouseover', event => {
    const target = (event.target as Element).closest<HTMLElement>('nav a, nav button, q');
    if (!target) return;
    const cut = target.scrollWidth > target.clientWidth || target.scrollHeight > target.clientHeight;
    if (cut) target.title = target.textContent;
    else target.removeAttribute('title');
  });
}

const createToc = () => el('nav', { class: 'mi-toc', 'aria-label': '목차' });
/** 로고와 이름, 그리고 테마, 설정, 도움말 버튼이 들어갈 자리 */
function createHead(tools: HTMLElement): HTMLElement {
  setTabIcon();
  return el('header', { class: 'mi-head' }, el('div', { class: 'mi-brand' }, icon('logo'), wordmark()), tools);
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
  resizable(left, 'explorer', '탐색기', settings.explorerWidth);
  resizable(right, 'side', '목차', settings.sideWidth);
  for (const panel of [left, right]) showFullOnHover(panel);
  document.body.replaceChildren(left, main, right);
  return { explorer, main, toc, memos, tools };
}

/** 도움말은 저장소의 문서가 아니라서 탐색기 자리에 목차를 둔다. 너비도 탐색기의 것을 쓴다. */
export function createHelpLayout(settings: Settings): Pick<Layout, 'main' | 'toc' | 'tools'> {
  const toc = createToc();
  const tools = el('div', { class: 'mi-tools' });
  const main = el('main');
  const left = el('aside', { class: 'mi-panel mi-explorer' }, createHead(tools), el('div', { class: 'mi-panel-body' }, toc));
  resizable(left, 'explorer', '목차', settings.explorerWidth);
  showFullOnHover(left);
  document.body.replaceChildren(left, main);
  return { main, toc, tools };
}
