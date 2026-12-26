import { t } from '../i18n.ts';
import { DEFAULTS, type Settings, saveSettings } from '../settings.ts';
import { el } from './dom.ts';
import { icon, setTabIcon, wordmark } from './icons.ts';

export type Layout = { explorer: HTMLElement; main: HTMLElement; toc: HTMLElement; memos: HTMLElement; tools: HTMLElement };

/** 창이 이보다 좁으면 패널을 접어 두고, 펴면 본문 위에 겹친다. */
const NARROW = { explorer: '(max-width: 760px)', side: '(max-width: 1000px)' };

/** 패널을 접고 펴는 버튼을 붙인다. 좁은 창에서 접고 편 것은 잠깐 보려는 것이라 save 를 부르지 않는다. */
function foldable(aside: HTMLElement, key: 'explorer' | 'side', name: string, wanted: boolean, save: (open: boolean) => void): HTMLElement {
  const narrow = matchMedia(NARROW[key]);
  const button = el('button', { type: 'button', class: 'mi-tool mi-toggle', onclick: () => {
    const open = aside.classList.contains('mi-closed');
    set(open);
    if (narrow.matches) return;
    wanted = open;
    save(open);
  } }, icon(key));
  const set = (open: boolean) => {
    aside.classList.toggle('mi-closed', !open);
    button.setAttribute('aria-label', open ? t.collapse(name) : t.expand(name));
    button.title = button.getAttribute('aria-label')!;
  };
  const fit = () => {
    aside.classList.toggle('mi-narrow', narrow.matches);
    set(wanted && !narrow.matches);
  };
  narrow.addEventListener('change', fit);
  fit();
  // 겹쳐 뜬 패널은 다른 곳을 누르거나, 갈 곳을 고르면 비켜난다.
  document.addEventListener('pointerdown', event => {
    if (narrow.matches && !aside.contains(event.target as Node) && (event.target as Element).closest('main, .mi-panel')) set(false);
  });
  aside.addEventListener('click', event => {
    if (narrow.matches && (event.target as Element).closest('nav a, ol button')) set(false);
  });
  return button;
}

/** 아래로 읽어 내려가는 동안 mi-down 을 붙인다. 아주 좁은 창에서 글을 가리는 버튼을 style.css 가 숨긴다. */
function watchReading(): void {
  let last = scrollY;
  document.addEventListener('scroll', () => {
    if (scrollY > 40 && Math.abs(scrollY - last) < 8) return; // 손이 떨린 정도로는 바꾸지 않는다
    document.documentElement.classList.toggle('mi-down', scrollY > 40 && scrollY > last);
    last = scrollY;
  }, { passive: true });
}

const MIN_WIDTH = 180;
/** 본문 쪽 경계에 끌어서 너비를 바꾸는 손잡이를 붙인다. 화살표 키로도 바뀌고, 두 번 누르면 처음 너비로 돌아간다. */
function resizable(aside: HTMLElement, key: 'explorer' | 'side', name: string, width: number): void {
  const grip = el('div', { class: 'mi-grip', role: 'separator', tabindex: '0', 'aria-orientation': 'vertical', 'aria-label': t.widthOf(name),
    'aria-valuemin': String(MIN_WIDTH), title: t.resizeHint });
  const outward = key === 'explorer' ? 1 : -1; // 오른쪽 패널은 왼쪽으로 끌어야 넓어진다
  const limit = () => Math.round(innerWidth * (aside.classList.contains('mi-narrow') ? 0.8 : 0.4)); // style.css 의 --mi-max 와 같다
  const show = (next: number) => {
    aside.style.setProperty('--mi-width', `${next}px`);
    grip.setAttribute('aria-valuenow', String(next));
    grip.setAttribute('aria-valuemax', String(limit()));
  };
  const resize = (next: number) => show(Math.round(Math.max(MIN_WIDTH, Math.min(limit(), next))));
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

const createToc = () => el('nav', { class: 'mi-toc', 'aria-label': t.outline });
/** 로고와 이름, 그리고 테마, 설정, 도움말 버튼이 들어갈 자리 */
function createHead(tools: HTMLElement): HTMLElement {
  setTabIcon();
  return el('header', { class: 'mi-head' }, el('div', { class: 'mi-brand' }, icon('logo'), wordmark()), tools);
}

/** 페이지를 탐색기, 본문, 메모와 목차로 나눈다. */
export function createLayout(settings: Settings): Layout {
  const explorer = el('nav', { 'aria-label': t.fileExplorer });
  const toc = createToc();
  const memos = el('section', { class: `mi-memos${settings.memos ? ' mi-open' : ''}`, 'aria-label': t.note });
  const tools = el('div', { class: 'mi-tools' });
  const main = el('main');
  const head = createHead(tools);
  const left = el('aside', { class: 'mi-panel mi-explorer' }, head, el('div', { class: 'mi-panel-body' }, explorer));
  head.append(foldable(left, 'explorer', t.explorer, settings.explorer, explorer => void saveSettings({ explorer })));
  const right = el('aside', { class: 'mi-panel mi-side' }, memos, el('div', { class: 'mi-panel-body' }, toc));
  right.prepend(foldable(right, 'side', t.outline, settings.side, side => void saveSettings({ side })));
  resizable(left, 'explorer', t.explorer, settings.explorerWidth);
  resizable(right, 'side', t.outline, settings.sideWidth);
  for (const panel of [left, right]) showFullOnHover(panel);
  watchReading();
  document.body.replaceChildren(left, main, right);
  return { explorer, main, toc, memos, tools };
}

/** 도움말은 저장소의 문서가 아니라서 탐색기 자리에 목차를 둔다. 너비도 탐색기의 것을 쓴다. */
export function createHelpLayout(settings: Settings): Pick<Layout, 'main' | 'toc' | 'tools'> {
  const toc = createToc();
  const tools = el('div', { class: 'mi-tools' });
  const main = el('main');
  const head = createHead(tools);
  const left = el('aside', { class: 'mi-panel mi-explorer' }, head, el('div', { class: 'mi-panel-body' }, toc));
  head.append(foldable(left, 'explorer', t.outline, true, () => {}));
  resizable(left, 'explorer', t.outline, settings.explorerWidth);
  showFullOnHover(left);
  watchReading();
  document.body.replaceChildren(left, main);
  return { main, toc, tools };
}
