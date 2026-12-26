import { buildDoc } from './doc.ts';
import { readText } from './files.ts';
import { canonicalUrl } from './paths.ts';

async function start(): Promise<void> {
  const url = canonicalUrl(location.href);
  const doc = buildDoc(url, await readText(url));
  document.body.replaceChildren(document.adoptNode(doc.body));

  document.addEventListener('selectionchange', () => {
    const selection = getSelection();
    const span = selection?.rangeCount ? doc.dom.spanOf(selection.getRangeAt(0)) : null;
    if (span) doc.body.dataset.selectedLines = doc.dom.index.linesOf(span).join('-');
    else delete doc.body.dataset.selectedLines;
  });
}

// 어떤 오류가 나도 mi-ready 를 붙여 Chrome 의 원래 화면이라도 보이게 한다.
const reveal = () => document.documentElement.classList.add('mi-ready');
document.addEventListener('DOMContentLoaded', () => {
  start().catch(error => console.error('[mi-reader]', error)).finally(reveal);
});
