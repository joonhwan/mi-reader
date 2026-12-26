import { readListing } from '../files.ts';
import { findRoot, parseListing, visibleEntries } from '../listing.ts';
import { canonicalUrl, isHtml } from '../paths.ts';
import type { Entry } from '../types.ts';
import { el } from './dom.ts';

const FAILED = '폴더를 읽지 못했습니다';
const list = async (dirUrl: string): Promise<Entry[]> => parseListing(await readListing(dirUrl), dirUrl);
const nameOf = (dirUrl: string) => decodeURIComponent(dirUrl.split('/').at(-2)!);

/** 폴더 안의 목록. 지금 문서가 있는 폴더는 이어서 펼친다. */
async function renderFolder(dirUrl: string, fileUrl: string): Promise<HTMLElement> {
  const entries = visibleEntries(await list(dirUrl));
  return el('ul', {}, ...(await Promise.all(entries.map(entry => (entry.isDir ? folder(entry, fileUrl) : file(entry, fileUrl))))));
}

function file(entry: Entry, fileUrl: string): HTMLElement {
  const link = el('a', { href: entry.url, title: entry.name }, entry.name);
  if (isHtml(entry.name)) link.target = '_blank';
  if (canonicalUrl(entry.url) === fileUrl) link.setAttribute('aria-current', 'page');
  return el('li', {}, link);
}

async function folder(entry: Entry, fileUrl: string): Promise<HTMLElement> {
  const button = el('button', { type: 'button', title: entry.name, onclick: () => void toggle() }, entry.name);
  const item = el('li', {}, button);
  const setOpen = (open: boolean) => button.setAttribute('aria-expanded', String(open));
  async function toggle(): Promise<void> {
    item.querySelector(':scope > ul, :scope > p')?.remove();
    const open = button.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (!open) return;
    const inside = await renderFolder(entry.url, fileUrl).catch(() => el('p', {}, FAILED));
    // 읽는 사이에 다시 접었거나 두 번 눌렀으면 버린다.
    if (button.getAttribute('aria-expanded') === 'true' && item.childElementCount === 1) item.append(inside);
  }
  setOpen(false);
  if (fileUrl.startsWith(canonicalUrl(entry.url))) await toggle();
  return item;
}

/** 탐색기를 그리고 Git 루트의 주소를 돌려준다. 저장소가 아니거나 폴더를 읽지 못하면 null 이다. */
export async function mountExplorer(nav: HTMLElement, fileUrl: string): Promise<string | null> {
  try {
    const root = await findRoot(fileUrl, list);
    const top = root ?? fileUrl.replace(/[^/]*$/, '');
    nav.replaceChildren(el('h2', {}, nameOf(top)), await renderFolder(top, fileUrl));
    nav.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    return root;
  } catch (error) {
    console.error('[mi-reader]', error);
    nav.replaceChildren(el('p', {}, FAILED));
    return null;
  }
}
