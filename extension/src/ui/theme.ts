import { type ThemeSetting, saveSettings } from '../settings.ts';
import { el } from './dom.ts';

export type Theme = 'light' | 'dark';
const NEXT: Record<ThemeSetting, ThemeSetting> = { system: 'light', light: 'dark', dark: 'system' };
const LABEL: Record<ThemeSetting, string> = { system: '시스템', light: '밝게', dark: '어둡게' };

/** 테마를 적용하고, 누를 때마다 시스템 → 밝게 → 어둡게로 바꾸는 버튼을 돌려준다. */
export function createTheme(setting: ThemeSetting, onChange: (theme: Theme) => void): { button: HTMLElement; current(): Theme } {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const current = (): Theme => (setting === 'system' ? (system.matches ? 'dark' : 'light') : setting);
  const button = el('button', {
    type: 'button',
    title: '테마 바꾸기',
    onclick: () => {
      setting = NEXT[setting];
      void saveSettings({ theme: setting });
      apply();
    },
  });
  function apply(): void {
    button.textContent = `테마: ${LABEL[setting]}`;
    const { dataset } = document.documentElement;
    const before = dataset.theme;
    dataset.theme = current();
    if (before && before !== dataset.theme) onChange(current());
  }
  system.addEventListener('change', apply);
  apply();
  return { button, current };
}
