import { canonicalUrl } from './paths.ts';
import type { Memo, MemoSet } from './types.ts';

export type MemoStore = {
  load(): Promise<MemoSet>;
  update(fn: (set: MemoSet) => MemoSet): Promise<MemoSet>;
  /** 이 탭이든 다른 탭이든 목록이 바뀌면 부른다. */
  subscribe(fn: (set: MemoSet) => void): void;
};

const EMPTY: MemoSet = { version: '', memos: [] };

/** origin 이 생기기 전에 저장한 메모를 읽는다. */
function withOrigins({ version, memos }: MemoSet): MemoSet {
  return {
    version,
    memos: memos.map((memo: Omit<Memo, 'origin'> & { origin?: Memo['origin'] }) => ({
      ...memo, origin: memo.origin ?? { version: memo.span ? version : '', anchor: memo.anchor, span: memo.span ?? { start: 0, end: 0 } },
    })),
  };
}

/** 문서 하나의 메모 목록. 같은 문서를 연 탭끼리 함께 쓴다. */
export function memoStore(fileUrl: string): MemoStore {
  const key = `memos:${canonicalUrl(fileUrl)}`;
  const load = async () => withOrigins(((await chrome.storage.local.get(key))[key] as MemoSet | undefined) ?? EMPTY);
  let last: Promise<unknown> = Promise.resolve(); // 읽고 쓰는 사이에 다른 수정이 끼어들지 않게 줄을 세운다
  return {
    load,
    update(fn) {
      const next = last.then(async () => {
        const set = fn(await load());
        await (set.memos.length ? chrome.storage.local.set({ [key]: set }) : chrome.storage.local.remove(key));
        return set;
      });
      last = next.catch(() => {});
      return next;
    },
    subscribe(fn) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && changes[key]) fn(withOrigins((changes[key].newValue as MemoSet | undefined) ?? EMPTY));
      });
    },
  };
}
