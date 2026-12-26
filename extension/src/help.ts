import { parseHash } from './hash.ts';
import { setLanguage, t } from './i18n.ts';
import { renderMarkdown } from './render/index.ts';
import { loadSettings } from './settings.ts';
import { createHelpLayout } from './ui/layout.ts';
import { createTheme } from './ui/theme.ts';
import { el } from './ui/dom.ts';
import { markCurrent, renderToc } from './ui/toc.ts';
import { settingsButton } from './ui/toolbar.ts';

/** 확장에 든 help.md 나 help.en.md 를 문서와 같은 모양으로 보여 준다. */
async function start(): Promise<void> {
  const settings = await loadSettings();
  setLanguage(settings.language);
  document.documentElement.lang = settings.language;
  document.title = t.helpTitle;
  const source = await (await fetch(settings.language === 'ko' ? 'help.md' : 'help.en.md')).text();
  const { html, headings } = renderMarkdown(source);
  const { main, toc, tools } = createHelpLayout(settings);
  tools.append(createTheme(settings.theme, () => {}).button, settingsButton(settings));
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
