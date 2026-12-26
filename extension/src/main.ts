import { mountAnnotations } from './annotate.ts';
import { type Doc, buildDoc, freshDoc } from './doc.ts';
import { FileReadError, readText } from './files.ts';
import { parseHash } from './hash.ts';
import { setLanguage, t } from './i18n.ts';
import { kindOf, opensInTab } from './kinds.ts';
import { canonicalUrl } from './paths.ts';
import { loadSettings } from './settings.ts';
import { drawDiagrams } from './ui/diagrams.ts';
import { mountExplorer } from './ui/explorer.ts';
import { createLayout } from './ui/layout.ts';
import { createTheme } from './ui/theme.ts';
import { setNotice, toast } from './ui/toast.ts';
import { markCurrent, renderToc } from './ui/toc.ts';
import { helpButton, settingsButton } from './ui/toolbar.ts';
import { mountZoom } from './ui/zoom.ts';

const POLL_MS = 1000;

/** 여러 화면 조각이 함께 쓰는 상태 */
export type App = {
  doc: Doc;
  /** Git 루트의 주소. 저장소가 아니면 null. 탐색기가 찾는 동안은 기다려야 한다. */
  rootUrl: Promise<string | null>;
  /** 켠 쪽이 하나라도 있으면 다시 그리기를 미룬다. */
  holdRefresh(key: string, on: boolean): void;
  /** 문서를 그릴 때마다 부른다. 이미 그린 문서가 있으면 바로 한 번 부른다. */
  onShow(fn: (doc: Doc) => void): void;
};

async function start(): Promise<void> {
  const url = canonicalUrl(location.href);
  document.documentElement.classList.toggle('mi-code', kindOf(url) !== 'md');
  const [source, settings] = await Promise.all([readText(url), loadSettings()]);
  setLanguage(settings.language);
  const layout = createLayout(settings);
  const theme = createTheme(settings.theme, next => void drawDiagrams(app.doc, next));
  layout.tools.append(theme.button, settingsButton(settings, () => finishMemos()), helpButton());

  const holds = new Set<string>();
  const listeners: ((doc: Doc) => void)[] = [];
  const app: App = {
    doc: buildDoc(url, source),
    rootUrl: mountExplorer(layout.explorer, url, settings.allFiles),
    holdRefresh: (key, on) => void (on ? holds.add(key) : holds.delete(key)),
    onShow: fn => {
      listeners.push(fn);
      fn(app.doc);
    },
  };

  function show(doc: Doc): void {
    const { scrollX, scrollY } = window;
    app.doc = doc;
    layout.main.replaceChildren(document.adoptNode(doc.body));
    for (const link of doc.body.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (link.protocol === 'file:' && opensInTab(kindOf(link.pathname))) link.target = '_blank';
    }
    document.title = doc.headings[0]?.text || decodeURIComponent(url.split('/').at(-1)!);
    renderToc(layout.toc, doc.body, doc.headings);
    for (const fn of listeners) fn(doc);
    scrollTo(scrollX, scrollY);
  }

  let clearArrival = () => {};
  /** 도착한 줄을 잠깐 표시한다. 서서히 사라지는 모양과 시간은 style.css 의 mi-arrived 에 있다. */
  function markArrival(ranges: Range[]): void {
    clearArrival();
    const elements = new Set(ranges.map(range => range.startContainer.parentElement!));
    CSS.highlights.set('mi-target', new Highlight(...ranges));
    void layout.main.offsetWidth; // 방금 뗀 클래스를 다시 붙일 때도 처음부터 움직이게 한다
    for (const element of elements) element.classList.add('mi-arrived');
    const timer = setTimeout(() => clearArrival(), 2800);
    clearArrival = () => {
      clearTimeout(timer);
      CSS.highlights.delete('mi-target');
      for (const element of elements) element.classList.remove('mi-arrived');
    };
  }
  function goToHash(): void {
    const target = parseHash(location.hash);
    if (!target) return;
    if ('slug' in target) {
      const byId = [...app.doc.body.querySelectorAll('[id], a[name]')]
        .find(e => e.id === target.slug || e.getAttribute('name') === target.slug);
      const title = app.doc.body.querySelector(`[data-slug="${CSS.escape(target.slug)}"]`);
      (title ?? byId)?.scrollIntoView({ block: 'start' });
      return;
    }
    const span = app.doc.dom.index.spanOfLines(target.lines);
    const ranges = span ? app.doc.dom.rangesOf(span) : [];
    if (!ranges[0]) return;
    const { top } = ranges[0].getBoundingClientRect();
    scrollTo({ top: scrollY + top - innerHeight / 3 });
    markArrival(ranges);
  }

  async function poll(): Promise<void> {
    try {
      if (document.visibilityState === 'visible' && !holds.size) {
        const next = await freshDoc(app.doc);
        setNotice(null);
        if (next !== app.doc) {
          await drawDiagrams(next, theme.current()); // 그림까지 그린 뒤 바꿔야 스크롤이 튀지 않는다
          if (!holds.size) show(next);
        }
      }
    } catch (error) {
      if (!chrome.runtime?.id) {
        toast(t.updated);
        return;
      }
      if (error instanceof FileReadError) setNotice(t.fileMissing);
      else console.error('[mi-reader]', error);
    }
    setTimeout(poll, POLL_MS);
  }

  document.addEventListener('selectionchange', () => {
    const selection = getSelection();
    const { doc } = app;
    const span = selection?.rangeCount ? doc.dom.spanOf(selection.getRangeAt(0)) : null;
    if (span) doc.body.dataset.selectedLines = doc.dom.index.linesOf(span).join('-');
    else delete doc.body.dataset.selectedLines;
    app.holdRefresh('selection', span !== null);
  });
  document.addEventListener('scroll', () => markCurrent(layout.toc, app.doc.body), { passive: true });
  addEventListener('hashchange', goToHash);
  // 지금과 같은 주소를 다시 누르면 hashchange 가 오지 않는다.
  document.addEventListener('click', event => {
    const link = (event.target as Element).closest?.('a[href^="#"]');
    if (link && link.getAttribute('href') === location.hash) goToHash();
  });

  show(app.doc);
  mountZoom(app, layout.main); // 메모 번호가 버튼 위에 오게 먼저 붙인다
  const finishMemos = mountAnnotations(app, layout.main, layout.memos);
  reveal();
  await drawDiagrams(app.doc, theme.current());
  goToHash();
  setTimeout(poll, POLL_MS);
}

// 어떤 오류가 나도 mi-ready 를 붙여 Chrome 의 원래 화면이라도 보이게 한다.
const reveal = () => document.documentElement.classList.add('mi-ready');
const run = () => void start().catch(error => console.error('[mi-reader]', error)).finally(reveal);
// md 에는 문서를 읽기 전에, 코드 파일에는 읽는 중이나 읽은 뒤에 들어온다.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
else run();
