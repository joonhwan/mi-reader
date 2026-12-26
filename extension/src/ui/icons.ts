import logoSvg from '../../static/logo.svg';
import { el } from './dom.ts';

const line = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ICONS = {
  logo: logoSvg,
  system: line('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>'),
  light: line('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
  dark: line('<path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2z"/>'),
  explorer: line('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/>'),
  side: line('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M14.5 4.5v15"/>'),
  settings: line('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>'),
  help: line('<circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.9 2.4c-.8.4-1.3 1-1.3 1.9M12 17h.01"/>'),
  enlarge: line('<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>'),
  close: line('<path d="M6 6l12 12M18 6L6 18"/>'),
};
export type IconName = keyof typeof ICONS;

/** 장식이라 읽어 주지 않는다. 이름은 감싸는 버튼에 붙인다. */
export function icon(name: IconName): HTMLElement {
  const span = el('span', { class: 'mi-icon', 'aria-hidden': 'true' });
  span.innerHTML = ICONS[name];
  return span;
}

/** 로고 옆의 이름. 하이픈 대신 굵기로 나누므로 읽어 줄 이름은 따로 붙인다. */
export const wordmark = () =>
  el('span', { class: 'mi-wordmark', role: 'img', 'aria-label': 'mi-reader' }, el('b', {}, 'mi'), 'reader');

/** 탭에도 로고를 띄운다. 로컬 파일에는 아이콘이 없다. */
export function setTabIcon(): void {
  document.head.append(el('link', { rel: 'icon', href: `data:image/svg+xml,${encodeURIComponent(logoSvg)}` }));
}
