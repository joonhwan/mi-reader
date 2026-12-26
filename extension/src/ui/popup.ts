import { t } from '../i18n.ts';
import { el } from './dom.ts';

let popup: HTMLElement | undefined;
/** 열려 있는 입력창을 마치는 함수. 쓰던 글은 저장한다. */
let commit: (() => void) | undefined;

export function closePopup(): void {
  popup?.remove();
  popup = undefined;
}

/** 글자 바로 아래에 띄운다. 한 번에 하나만 뜬다. */
export function openPopup(at: DOMRect, ...children: HTMLElement[]): HTMLElement {
  closePopup();
  popup = el('div', { class: 'mi-popup' }, ...children);
  // 버튼을 누를 때 본문의 선택이 풀리지 않게 한다.
  popup.addEventListener('mousedown', event => {
    if (!(event.target instanceof HTMLTextAreaElement)) event.preventDefault();
  });
  document.body.append(popup);
  const left = Math.min(Math.max(8, at.left), innerWidth - popup.offsetWidth - 8);
  const below = at.bottom + 8;
  const wanted = below + popup.offsetHeight < innerHeight ? below : at.top - popup.offsetHeight - 8;
  // 화면보다 긴 글을 선택하면 끝이 화면 밖에 있을 수 있다.
  const top = Math.max(8, Math.min(wanted, innerHeight - popup.offsetHeight - 8));
  popup.style.left = `${left + scrollX}px`;
  popup.style.top = `${top + scrollY}px`;
  return popup;
}

/** 메모를 쓰는 중인가 */
export const isEditing = () => commit !== undefined;
/** 열린 입력창이 있으면 쓰던 글을 저장하고 닫는다. 새 메모를 비워 두었으면 그냥 닫는다. */
export const commitEditor = () => commit?.();

export type EditorResult = { type: 'save'; note: string } | { type: 'delete' } | { type: 'cancel' };

/** 메모 입력창. note 가 null 이면 새 메모다. 열린 입력창이 있으면 먼저 commitEditor 로 마쳐야 한다. */
export function openEditor(at: DOMRect, note: string | null, done: (result: EditorResult) => void): void {
  const finish = (result: EditorResult) => {
    commit = undefined;
    closePopup();
    done(result);
  };
  const input = el('textarea', { 'aria-label': t.note, rows: '3', placeholder: t.notePlaceholder });
  input.value = note ?? '';
  const save = () => finish({ type: 'save', note: input.value.trim() });
  const began = input.value;
  input.addEventListener('keydown', event => {
    if (event.isComposing) return; // 한글을 조합하는 중의 Enter 는 글자를 확정하는 것이다
    if (event.key === 'Escape') finish({ type: 'cancel' });
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      save();
    }
  });
  openPopup(at, input, el('div', { class: 'mi-actions' },
    el('button', { type: 'button', class: 'mi-primary', onclick: save }, t.save),
    el('button', { type: 'button', onclick: () => finish({ type: 'cancel' }) }, t.cancel),
    ...(note === null ? [] : [el('button', { type: 'button', class: 'mi-danger', onclick: () => finish({ type: 'delete' }) }, t.remove)]),
  ));
  commit = () => (input.value.trim() === began.trim() ? finish({ type: 'cancel' }) : save());
  input.focus({ preventScroll: true });
}
