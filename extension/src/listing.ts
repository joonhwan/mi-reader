import { isHtml } from './paths.ts';
import type { Entry } from './types.ts';

export class ListingFormatError extends Error {}

/**
 * Chrome 이 만드는 폴더 페이지를 해석한다. 공개된 형식이 아니라 Chrome 이 바꾸면 깨질 수 있으므로
 * 형식을 아는 코드는 여기에만 둔다.
 */
export function parseListing(html: string, dirUrl: string): Entry[] {
  if (!/<script>start\(".*"\);<\/script>/.test(html)) throw new ListingFormatError('폴더 페이지 형식이 다릅니다');
  // 이름에 `);` 가 들어갈 수 있어 </script> 까지 잡는다.
  return [...html.matchAll(/<script>addRow\((.*)\);<\/script>/g)].map(match => {
    const [name, href, isDir] = JSON.parse(`[${match[1]}]`) as [string, string, 0 | 1];
    return { name, url: dirUrl + href + (isDir ? '/' : ''), isDir: isDir === 1 };
  });
}

/** 문서가 있는 폴더부터 위로 올라가며 `.git` 이 있는 폴더를 찾는다. worktree 에서는 `.git` 이 파일이다. */
export async function findRoot(fileUrl: string, list: (dirUrl: string) => Promise<Entry[]>): Promise<string | null> {
  let dir = fileUrl.replace(/[^/]*$/, '');
  for (;;) {
    if ((await list(dir)).some(entry => entry.name === '.git')) return dir;
    const parent = dir.replace(/[^/]+\/$/, '');
    if (parent === dir || parent === 'file:///') return null;
    dir = parent;
  }
}

const HIDDEN = new Set(['.git', 'node_modules']);
const order = new Intl.Collator('ko', { numeric: true });

/** 탐색기에 보일 것만 남긴다. 폴더가 먼저 온다. */
export function visibleEntries(entries: Entry[]): Entry[] {
  return entries
    .filter(entry => (entry.isDir ? !HIDDEN.has(entry.name) : /\.(md|markdown)$/i.test(entry.name) || isHtml(entry.name)))
    .sort((a, b) => Number(b.isDir) - Number(a.isDir) || order.compare(a.name, b.name));
}
