import { el } from './dom.ts';

let popup: HTMLElement | undefined;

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
  const top = below + popup.offsetHeight < innerHeight ? below : Math.max(8, at.top - popup.offsetHeight - 8);
  popup.style.left = `${left + scrollX}px`;
  popup.style.top = `${top + scrollY}px`;
  return popup;
}

export type EditorResult = { type: 'save'; note: string } | { type: 'delete' } | { type: 'cancel' };

/** 메모 입력창. note 가 null 이면 새 메모다. */
export function openEditor(at: DOMRect, note: string | null, done: (result: EditorResult) => void): void {
  const finish = (result: EditorResult) => {
    closePopup();
    done(result);
  };
  const input = el('textarea', { 'aria-label': '메모', rows: '3', placeholder: '메모 (비워 두면 위치만 남깁니다)' });
  input.value = note ?? '';
  const save = () => finish({ type: 'save', note: input.value.trim() });
  input.addEventListener('keydown', event => {
    if (event.isComposing) return; // 한글을 조합하는 중의 Enter 는 글자를 확정하는 것이다
    if (event.key === 'Escape') finish({ type: 'cancel' });
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      save();
    }
  });
  openPopup(at, input, el('div', { class: 'mi-actions' },
    el('button', { type: 'button', class: 'mi-primary', onclick: save }, '저장'),
    el('button', { type: 'button', onclick: () => finish({ type: 'cancel' }) }, '취소'),
    ...(note === null ? [] : [el('button', { type: 'button', class: 'mi-danger', onclick: () => finish({ type: 'delete' }) }, '삭제')]),
  ));
  input.focus({ preventScroll: true });
}
