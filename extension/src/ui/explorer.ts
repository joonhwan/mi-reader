import { readListing } from '../files.ts';
import { t } from '../i18n.ts';
import { isDocument, kindOf, opensInTab } from '../kinds.ts';
import { findRoot, parseListing, visibleEntries } from '../listing.ts';
import { canonicalUrl } from '../paths.ts';
import { saveSettings } from '../settings.ts';
import type { Entry } from '../types.ts';
import { el } from './dom.ts';

const list = async (dirUrl: string): Promise<Entry[]> => parseListing(await readListing(dirUrl), dirUrl);
const nameOf = (dirUrl: string) => decodeURIComponent(dirUrl.split('/').at(-2)!);

/** 폴더 안의 목록. 지금 문서가 있는 폴더는 이어서 펼친다. */
async function renderFolder(dirUrl: string, fileUrl: string): Promise<HTMLElement> {
  const entries = visibleEntries(await list(dirUrl));
  return el('ul', {}, ...(await Promise.all(entries.map(entry => (entry.isDir ? folder(entry, fileUrl) : file(entry, fileUrl))))));
}

function file(entry: Entry, fileUrl: string): HTMLElement {
  const kind = kindOf(entry.name);
  const other: Record<string, string> = isDocument(kind) ? {} : { class: 'mi-other' };
  if (kind === 'none') return el('li', other, el('span', { title: t.cannotOpen(entry.name) }, entry.name));
  const link = el('a', { href: entry.url }, entry.name);
  if (opensInTab(kind)) link.target = '_blank';
  const current = canonicalUrl(entry.url) === fileUrl;
  if (current) link.setAttribute('aria-current', 'page');
  return el('li', current ? {} : other, link); // 지금 파일은 문서만 볼 때도 남긴다
}

async function folder(entry: Entry, fileUrl: string): Promise<HTMLElement> {
  const button = el('button', { type: 'button', onclick: () => void toggle() }, entry.name);
  const item = el('li', {}, button);
  const setOpen = (open: boolean) => button.setAttribute('aria-expanded', String(open));
  async function toggle(): Promise<void> {
    item.querySelector(':scope > ul, :scope > p')?.remove();
    const open = button.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (!open) return;
    const inside = await renderFolder(entry.url, fileUrl).catch(() => el('p', {}, t.folderFailed));
    // 읽는 사이에 다시 접었거나 두 번 눌렀으면 버린다.
    if (button.getAttribute('aria-expanded') === 'true' && item.childElementCount === 1) item.append(inside);
  }
  setOpen(false);
  if (fileUrl.startsWith(canonicalUrl(entry.url))) await toggle();
  return item;
}

/** 문서만 볼지 모든 파일을 볼지 고른다. 목록은 다 만들어 두고 CSS 로 감추므로 펼친 폴더가 그대로 남는다. */
function filterButtons(nav: HTMLElement, allFiles: boolean): HTMLElement {
  const buttons = ([[t.docsOnly, false], [t.allFiles, true]] as const).map(([name, all]) => {
    const button = el('button', { type: 'button', onclick: () => {
      set(all);
      void saveSettings({ allFiles: all });
    } }, name);
    return { all, button };
  });
  const set = (all: boolean) => {
    nav.classList.toggle('mi-docs-only', !all);
    for (const { button, all: own } of buttons) button.setAttribute('aria-pressed', String(own === all));
  };
  set(allFiles);
  return el('div', { class: 'mi-filter', role: 'group', 'aria-label': t.shownFiles }, ...buttons.map(({ button }) => button));
}

/** 탐색기를 그리고 Git 루트의 주소를 돌려준다. 저장소가 아니거나 폴더를 읽지 못하면 null 이다. */
export async function mountExplorer(nav: HTMLElement, fileUrl: string, allFiles: boolean): Promise<string | null> {
  try {
    const root = await findRoot(fileUrl, list);
    const top = root ?? fileUrl.replace(/[^/]*$/, '');
    nav.replaceChildren(el('h2', {}, nameOf(top)), filterButtons(nav, allFiles), await renderFolder(top, fileUrl));
    nav.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    return root;
  } catch (error) {
    console.error('[mi-reader]', error);
    nav.replaceChildren(el('p', {}, t.folderFailed));
    return null;
  }
}
