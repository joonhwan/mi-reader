import { t } from '../i18n.ts';
import type { App } from '../main.ts';
import { el } from './dom.ts';
import { icon } from './icons.ts';

/** 두 번 누르면 두 번째 클릭이 방금 연 창이나 닫힌 창 아래의 본문에 닿는다. 그것은 세지 않는다. */
const repeated = (event: MouseEvent) => event.detail > 1;

/**
 * 그림을 페이지 위에 크게 띄운다. 처음에는 창에 맞추고, 그림을 누르면 원래 크기와 오간다.
 * 크기는 style.css 의 mi-zoom 이 정한다. width 와 height 는 원래 크기다.
 */
function open(picture: HTMLElement | SVGElement, width: number, height: number): void {
  picture.classList.add('mi-picture');
  picture.style.setProperty('--mi-w', String(width));
  picture.style.setProperty('--mi-h', String(height));
  // 창 자체에 초점을 두어야 화살표 키로 스크롤된다.
  const dialog = el('dialog', { class: 'mi-zoom', 'aria-label': t.enlarged, autofocus: '' }, picture,
    el('button', { type: 'button', class: 'mi-tool', title: t.close, 'aria-label': t.close }, icon('close')));
  dialog.addEventListener('click', event => {
    if (repeated(event)) return;
    if (!picture.contains(event.target as Node)) {
      dialog.close();
      return;
    }
    // 누른 곳이 커서 아래에 그대로 있게 한다.
    const before = picture.getBoundingClientRect();
    dialog.classList.toggle('mi-actual');
    const after = picture.getBoundingClientRect();
    dialog.scrollBy(after.left + (event.clientX - before.left) / before.width * after.width - event.clientX,
      after.top + (event.clientY - before.top) / before.height * after.height - event.clientY);
  });
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  dialog.classList.toggle('mi-grows', width > picture.getBoundingClientRect().width);
}

function openImage(image: HTMLImageElement): void {
  const { naturalWidth, naturalHeight } = image;
  if (!naturalWidth || !naturalHeight) return; // 불러오지 못한 이미지
  // 크기가 적혀 있지 않은 SVG 나 width 로 늘린 이미지는 본문에서 더 크게 보일 수 있다. 그보다 작아지지 않게 한다.
  const scale = Math.max(1, image.getBoundingClientRect().width / naturalWidth);
  open(el('img', { src: image.currentSrc, alt: image.alt }), naturalWidth * scale, naturalHeight * scale);
}

function openDiagram(figure: Element): void {
  const svg = figure.querySelector('svg')!;
  const { width, height } = svg.viewBox.baseVal ?? svg.getBoundingClientRect();
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.style.maxWidth = 'none'; // style 속성에는 mermaid 의 색과 글꼴도 들어 있어 통째로 지우면 안 된다
  open(copy, width, height);
}

/** 이미지를 누르거나 mermaid 그림의 버튼을 누르면 크게 띄운다. 그림 속 글자는 선택할 수 있어야 해서 그림은 버튼으로 연다. */
export function mountZoom(app: App, main: HTMLElement): void {
  main.addEventListener('click', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || image.closest('a, button, summary')) return;
    // 글자를 끌다가 이미지 위에서 떼면 click 이 이미지에 오지 않는다. Shift+클릭은 선택을 늘리는 것이다.
    if (!repeated(event) && !event.shiftKey) openImage(image);
  });

  // 버튼은 본문에 넣지 않고 위에 겹친다. 그림마다 하나씩 두어 키보드로도 닿는다.
  const layer = el('div', { class: 'mi-zooms' });
  const buttons = new Map<Element, HTMLElement>();
  function place(): void {
    const base = layer.getBoundingClientRect();
    for (const figure of app.doc.body.querySelectorAll('.mi-diagram')) {
      let button = buttons.get(figure);
      if (!button) {
        button = el('button', { type: 'button', class: 'mi-tool', title: t.enlarge, 'aria-label': t.enlarge, onclick: () => openDiagram(figure) }, icon('enlarge'));
        buttons.set(figure, button);
        layer.append(button);
      }
      const { right, top } = figure.getBoundingClientRect();
      button.style.left = `${right - base.left - 32}px`; // 버튼 너비 28 과 틈 4
      button.style.top = `${top - base.top + 4}px`;
    }
  }
  main.addEventListener('pointerover', event => {
    const over = (event.target as Element).closest('.mi-diagram');
    for (const [figure, button] of buttons) button.classList.toggle('mi-shown', figure === over);
  });
  const resized = new ResizeObserver(place);
  app.onShow(doc => {
    buttons.clear();
    layer.replaceChildren();
    main.append(layer);
    resized.disconnect();
    resized.observe(doc.body);
  });
}
