import { beforeEach, expect, test, vi } from 'vitest';
import { memoStore } from '../src/memos.ts';
import { idx, memoSet } from './helpers.ts';

let data: Record<string, unknown>;
let listeners: ((changes: Record<string, { newValue?: unknown }>, area: string) => void)[];
beforeEach(() => {
  data = {};
  listeners = [];
  const emit = (key: string, newValue?: unknown) => listeners.forEach(fn => fn({ [key]: { newValue } }, 'local'));
  vi.stubGlobal('chrome', { storage: {
    local: {
      get: async (key: string) => (key in data ? { [key]: structuredClone(data[key]) } : {}),
      set: async (items: Record<string, unknown>) => { Object.assign(data, structuredClone(items)); Object.entries(items).forEach(([k, v]) => emit(k, v)); },
      remove: async (key: string) => { delete data[key]; emit(key); },
    },
    onChanged: { addListener: (fn: (typeof listeners)[number]) => listeners.push(fn) },
  } });
});
const set = memoSet('v1', idx('가 나'), '나');

test('인코딩이 다른 주소도 같은 목록을 쓴다', async () => {
  await memoStore('file:///d:/r/it%27s.md').update(() => set);
  expect(await memoStore("file:///D:/r/it's.md#L3").load()).toEqual(set);
  expect((await memoStore('file:///D:/r/b.md').load()).memos).toEqual([]);
});
test('비우면 저장 공간에서 지운다', async () => {
  const store = memoStore('file:///D:/a.md');
  await store.update(() => set);
  expect(Object.keys(data)).toHaveLength(1);
  await store.update(old => ({ ...old, memos: [] }));
  expect(data).toEqual({});
});
test('잇달아 고쳐도 잃지 않는다', async () => {
  const store = memoStore('file:///D:/a.md');
  const add = (id: string) => store.update(old => ({ ...old, memos: [...old.memos, { ...set.memos[0]!, id }] }));
  await Promise.all([add('a'), add('b'), add('c')]);
  expect((await store.load()).memos.map(memo => memo.id)).toEqual(['a', 'b', 'c']);
});
test('바뀌면 알린다', async () => {
  const store = memoStore('file:///D:/a.md');
  const seen: number[] = [];
  store.subscribe(next => seen.push(next.memos.length));
  await store.update(() => set);
  await memoStore('file:///D:/b.md').update(() => set);
  await store.update(old => ({ ...old, memos: [] }));
  expect(seen).toEqual([1, 0]);
});
test('origin 이 없던 때 저장한 메모도 읽는다', async () => {
  const { origin, ...old } = set.memos[0]!;
  data['memos:file:///D:/a.md'] = { version: 'v1', memos: [old] };
  expect((await memoStore('file:///D:/a.md').load()).memos[0]!.origin).toEqual(origin);
});
