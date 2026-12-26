import { el } from './dom.ts';

let shown: { element: HTMLElement; timer: ReturnType<typeof setTimeout> } | undefined;

/** 화면 아래에 잠깐 알린다. */
export function toast(message: string): void {
  dismiss();
  const element = el('div', { class: 'mi-toast', role: 'status' }, message);
  document.body.append(element);
  shown = { element, timer: setTimeout(dismiss, 4000) };
}

function dismiss(): void {
  if (!shown) return;
  clearTimeout(shown.timer);
  shown.element.remove();
  shown = undefined;
}

const notice = () => document.querySelector('.mi-notice');
/** 문제가 풀릴 때까지 위쪽에 띄워 두는 알림. null 이면 지운다. */
export function setNotice(message: string | null): void {
  if (message === null) notice()?.remove();
  else if (!notice()) document.body.append(el('div', { class: 'mi-notice', role: 'alert' }, message));
}
