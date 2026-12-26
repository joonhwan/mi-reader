import { t } from '../i18n.ts';
import type { Heading } from '../types.ts';
import { el } from './dom.ts';

/** 목차를 그린다. article 안의 제목은 headings 와 순서가 같다. */
export function renderToc(nav: HTMLElement, article: HTMLElement, headings: Heading[]): void {
  const top = Math.min(...headings.map(heading => heading.level));
  nav.replaceChildren(...headings.map(({ level, slug, text }) =>
    el('a', { href: `#${encodeURIComponent(slug)}`, style: `--depth: ${level - top}` }, text || t.noTitle)));
  markCurrent(nav, article);
}

/** 지금 읽는 섹션을 표시한다. 화면 위쪽을 지난 마지막 제목이다. */
export function markCurrent(nav: HTMLElement, article: HTMLElement): void {
  const titles = [...article.querySelectorAll('[data-slug]')];
  const passed = titles.filter(title => title.getBoundingClientRect().top <= 100).length;
  [...nav.children].forEach((link, i) => {
    if (i !== Math.max(0, passed - 1)) return link.removeAttribute('aria-current');
    if (link.hasAttribute('aria-current')) return;
    link.setAttribute('aria-current', 'true');
    link.scrollIntoView({ block: 'nearest' });
  });
}
