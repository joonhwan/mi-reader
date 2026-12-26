import { openHelp } from '../files.ts';
import { MARGINS, type Margin, type Settings, TARGETS, type TargetColor, saveSettings } from '../settings.ts';
import { el } from './dom.ts';
import { icon } from './icons.ts';

/** 색 이름마다 밝은 테마와 어두운 테마의 색이 style.css 에 있다. */
const applyTarget = (color: TargetColor) => document.documentElement.style.setProperty('--target', `var(--target-${color})`);

const applyMargin = (margin: Margin) => document.documentElement.style.setProperty('--measure', `var(--measure-${margin})`);
const applyScale = (scale: number) => document.documentElement.style.setProperty('--mi-scale', String(scale / 100));
/** 글자 크기나 여백이 바뀌면 문서 길이도 바뀐다. 화면 맨 위에 있던 블록을 제자리에 둔다. */
function keepReading(change: () => void): void {
  const blocks = document.querySelector('#mi-article')?.children ?? [];
  const block = [...blocks].find(e => e.getBoundingClientRect().bottom > 0);
  const before = block?.getBoundingClientRect();
  change();
  if (!block || !before?.height || scrollY === 0) return;
  const after = block.getBoundingClientRect();
  scrollBy(0, after.top - before.top * (after.height / before.height));
}

/** 본문 글자 크기를 고르는 막대. 끄는 동안 바로 보여 주고, 놓으면 저장한다. */
function scaleField(scale: number): HTMLElement {
  const shown = el('output', {}, `${scale}%`);
  const input = el('input', { type: 'range', min: '80', max: '200', step: '10', value: String(scale), 'aria-label': '본문 글자 크기' });
  input.addEventListener('input', () => {
    shown.textContent = `${input.value}%`;
    input.setAttribute('aria-valuetext', shown.textContent);
    keepReading(() => applyScale(input.valueAsNumber));
  });
  input.addEventListener('change', () => void saveSettings({ scale: input.valueAsNumber }));
  return el('div', { class: 'mi-field mi-scale' }, el('div', {}, el('strong', {}, '본문 글자 크기'), shown), input,
    el('p', {}, '브라우저의 확대/축소에 곱해집니다.'));
}

/** 여러 개 중에서 하나를 고르는 칸 */
function choiceField<K extends string>(legend: string, hint: string, names: Record<K, string>, current: K, pick: (key: K) => void, swatch?: (key: K) => string): HTMLElement {
  const labels = (Object.keys(names) as K[]).map(key => {
    const input = el('input', { type: 'radio', name: legend, value: key });
    input.checked = key === current;
    input.addEventListener('change', () => pick(key));
    return el('label', swatch ? { style: `--swatch: ${swatch(key)}` } : {}, input, el('span', {}, names[key]));
  });
  return el('div', { class: 'mi-field' }, el('fieldset', {}, el('legend', {}, legend), el('div', { class: 'mi-choices' }, ...labels)), el('p', {}, hint));
}

/** 설정 버튼. 누르면 바로 아래에 설정 창이 뜬다. 바깥을 누르거나 Esc 를 누르면 Chrome 이 닫는다. */
export function settingsButton(settings: Settings): HTMLElement {
  applyTarget(settings.target);
  applyScale(settings.scale);
  applyMargin(settings.margin);
  const dialog = el('div', { id: 'mi-settings', popover: 'auto', role: 'dialog', 'aria-label': '설정' },
    scaleField(settings.scale),
    choiceField('본문 좌우 여백', '창이 좁으면 여백부터 줄어듭니다.', MARGINS, settings.margin, margin => {
      keepReading(() => applyMargin(margin));
      void saveSettings({ margin });
    }),
    choiceField('찾아간 줄의 강조색', '#L42 처럼 줄 번호가 붙은 주소를 열 때 잠깐 칠하는 색입니다.', TARGETS, settings.target, target => {
      applyTarget(target);
      void saveSettings({ target });
    }, target => `var(--target-${target})`));
  const button = el('button', { type: 'button', class: 'mi-tool', title: '설정', 'aria-label': '설정', popovertarget: 'mi-settings' }, icon('settings'));
  // toggle 은 이미 그린 뒤에 와서 창이 튀어 보인다.
  dialog.addEventListener('beforetoggle', () => {
    const { left, bottom } = button.getBoundingClientRect();
    dialog.style.left = `${Math.max(0, Math.min(left, innerWidth - 272))}px`; // 창 너비 264 와 틈 8
    dialog.style.top = `${bottom + 6}px`;
  });
  document.body.append(dialog);
  return button;
}

export const helpButton = () =>
  el('button', { type: 'button', class: 'mi-tool', title: '도움말', 'aria-label': '도움말', onclick: () => void openHelp() }, icon('help'));
