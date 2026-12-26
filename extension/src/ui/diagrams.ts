import type { Mermaid } from 'mermaid';
import type { Doc } from '../doc.ts';
import { loadMermaid } from '../files.ts';
import { t } from '../i18n.ts';
import type { Theme } from './theme.ts';

const global = globalThis as { mermaid?: Mermaid };
let serial = 0;

async function draw(source: string, theme: Theme): Promise<string> {
  if (!global.mermaid) await loadMermaid();
  global.mermaid!.initialize({
    startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true, theme: theme === 'dark' ? 'dark' : 'default',
  });
  return (await global.mermaid!.render(`mi-diagram-${++serial}`, source)).svg;
}

/** mermaid 원문을 그림으로 바꾼다. 그리지 못하면 원문을 두고 이유를 적는다. 이미 그린 것은 테마만 바꿔 다시 그린다. */
export async function drawDiagrams(doc: Doc, theme: Theme): Promise<void> {
  for (const element of doc.body.querySelectorAll<HTMLElement>('.mi-mermaid, .mi-diagram')) {
    const source = element.dataset.source ?? element.textContent!;
    try {
      const svg = await draw(source, theme);
      if (element.dataset.source) {
        element.innerHTML = svg;
        continue;
      }
      const figure = element.ownerDocument.createElement('figure');
      figure.className = 'mi-diagram';
      figure.dataset.source = source;
      figure.dataset.b = element.dataset.b;
      figure.innerHTML = svg;
      element.replaceWith(figure);
      doc.dom.alias(element, figure);
    } catch (error) {
      if (element.dataset.source || element.nextElementSibling?.classList.contains('mi-diagram-error')) continue;
      const reason = element.ownerDocument.createElement('p');
      reason.className = 'mi-diagram-error';
      reason.textContent = t.diagramFailed(error instanceof Error ? error.message : String(error));
      element.after(reason);
    }
  }
}
