import { parseHash } from './hash.ts';
import { renderMarkdown } from './render/index.ts';
import { loadSettings } from './settings.ts';
import { createLayout } from './ui/layout.ts';
import { createTheme } from './ui/theme.ts';
import { el } from './ui/dom.ts';
import { markCurrent, renderToc } from './ui/toc.ts';

/** 확장에 든 help.md 를 문서와 같은 모양으로 보여 준다. */
async function start(): Promise<void> {
  const [source, settings] = await Promise.all([fetch('help.md').then(response => response.text()), loadSettings()]);
  const { html, headings } = renderMarkdown(source);
  const { explorer, main, toc, tools } = createLayout(settings);
  explorer.closest('aside')!.remove();
  tools.append(createTheme(settings.theme, () => {}).button);
  const article = el('article', { id: 'mi-article' });
  article.innerHTML = html;
  main.append(article);
  renderToc(toc, article, headings);
  const goToHash = () => {
    const target = parseHash(location.hash);
    if (target && 'slug' in target) article.querySelector(`[data-slug="${CSS.escape(target.slug)}"]`)?.scrollIntoView();
  };
  addEventListener('hashchange', goToHash);
  document.addEventListener('scroll', () => markCurrent(toc, article), { passive: true });
  goToHash();
}

start().catch(error => console.error('[mi-reader]', error)).finally(() => document.documentElement.classList.add('mi-ready'));
