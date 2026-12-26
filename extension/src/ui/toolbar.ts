import { openHelp } from '../files.ts';
import { LANGUAGES, t } from '../i18n.ts';
import { type Margin, type Settings, type TargetColor, saveSettings } from '../settings.ts';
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
  const input = el('input', { type: 'range', min: '80', max: '200', step: '10', value: String(scale), 'aria-label': t.scale });
  input.addEventListener('input', () => {
    shown.textContent = `${input.value}%`;
    input.setAttribute('aria-valuetext', shown.textContent);
    keepReading(() => applyScale(input.valueAsNumber));
  });
  input.addEventListener('change', () => void saveSettings({ scale: input.valueAsNumber }));
  return el('div', { class: 'mi-field mi-scale' }, el('div', {}, el('strong', {}, t.scale), shown), input,
    el('p', {}, t.scaleHint));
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

/**
 * 설정 버튼. 누르면 바로 아래에 설정 창이 뜬다. 바깥을 누르거나 Esc 를 누르면 Chrome 이 닫는다.
 * 언어를 바꾸면 페이지를 새로 고친다. 그 전에 끝내야 할 일은 beforeReload 로 받는다.
 */
export function settingsButton(settings: Settings, beforeReload = async () => {}): HTMLElement {
  applyTarget(settings.target);
  applyScale(settings.scale);
  applyMargin(settings.margin);
  const dialog = el('div', { id: 'mi-settings', popover: 'auto', role: 'dialog', 'aria-label': t.settings },
    scaleField(settings.scale),
    choiceField(t.margin, t.marginHint, t.margins, settings.margin, margin => {
      keepReading(() => applyMargin(margin));
      void saveSettings({ margin });
    }),
    choiceField(t.target, t.targetHint, t.targets, settings.target, target => {
      applyTarget(target);
      void saveSettings({ target });
    }, target => `var(--target-${target})`),
    // 읽지 못하는 언어로 바뀌어도 되돌릴 수 있게 이름을 두 언어로 적는다.
    choiceField('언어 / Language', t.languageHint, LANGUAGES, settings.language, language => {
      void Promise.all([saveSettings({ language }), beforeReload()]).finally(() => location.reload());
    }));
  const button = el('button', { type: 'button', class: 'mi-tool', title: t.settings, 'aria-label': t.settings, popovertarget: 'mi-settings' }, icon('settings'));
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
  el('button', { type: 'button', class: 'mi-tool', title: t.help, 'aria-label': t.help, onclick: () => void openHelp() }, icon('help'));
