import { openHelp } from '../files.ts';
import { type Settings, TARGETS, type TargetColor, saveSettings } from '../settings.ts';
import { el } from './dom.ts';
import { icon } from './icons.ts';

/** 색 이름마다 밝은 테마와 어두운 테마의 색이 style.css 에 있다. */
const applyTarget = (color: TargetColor) => document.documentElement.style.setProperty('--target', `var(--target-${color})`);

/** 설정 버튼. 누르면 바로 아래에 설정 창이 뜬다. 바깥을 누르거나 Esc 를 누르면 Chrome 이 닫는다. */
export function settingsButton(settings: Settings): HTMLElement {
  applyTarget(settings.target);
  const colors = Object.entries(TARGETS).map(([color, name]) => {
    const input = el('input', { type: 'radio', name: 'mi-target', value: color });
    input.checked = color === settings.target;
    input.addEventListener('change', () => {
      applyTarget(color as TargetColor);
      void saveSettings({ target: color as TargetColor });
    });
    return el('label', { style: `--target: var(--target-${color})` }, input, el('span', {}, name));
  });
  const dialog = el('div', { id: 'mi-settings', popover: 'auto', role: 'dialog', 'aria-label': '설정' },
    el('fieldset', {}, el('legend', {}, '찾아간 줄의 강조색'), el('div', { class: 'mi-colors' }, ...colors)),
    el('p', {}, '#L42 처럼 줄 번호가 붙은 주소를 열 때 잠깐 칠하는 색입니다.'));
  const button = el('button', { type: 'button', class: 'mi-tool', title: '설정', 'aria-label': '설정', popovertarget: 'mi-settings' }, icon('settings'));
  // toggle 은 이미 그린 뒤에 와서 창이 튀어 보인다.
  dialog.addEventListener('beforetoggle', () => {
    const { left, bottom } = button.getBoundingClientRect();
    dialog.style.left = `${left}px`;
    dialog.style.top = `${bottom + 6}px`;
  });
  document.body.append(dialog);
  return button;
}

export const helpButton = () =>
  el('button', { type: 'button', class: 'mi-tool', title: '도움말', 'aria-label': '도움말', onclick: () => void openHelp() }, icon('help'));
