import { el } from './dom.ts';

let shown: { element: HTMLElement; timer: ReturnType<typeof setTimeout> } | undefined;

/** 화면 아래에 잠깐 알린다. 할 일이 붙은 알림은 더 오래 둔다. */
export function toast(message: string, action?: { label: string; run(): void }): void {
  dismiss();
  const element = el('div', { class: 'mi-toast', role: 'status' }, message);
  if (action) element.append(el('button', { type: 'button', onclick: () => { dismiss(); action.run(); } }, action.label));
  document.body.append(element);
  shown = { element, timer: setTimeout(dismiss, action ? 15_000 : 4_000) };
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
