// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { ListingFormatError, findRoot, parseListing, visibleEntries } from '../src/listing.ts';
import type { Entry } from '../src/types.ts';

const chrome159 = readFileSync('test/fixtures/listing-chrome159.html', 'utf8');
const empty = readFileSync('test/fixtures/listing-empty.html', 'utf8');

test('특이한 이름도 읽는다', () => {
  const entries = parseListing(chrome159, 'file:///D:/repo/');
  expect(entries.map(e => e.name)).toEqual(expect.arrayContaining(['a.md', 'b#1.md', '100%.md', 'c);d.md', "it's.md", '설계 문서']));
  expect(entries.find(e => e.name === 'b#1.md')).toEqual({ name: 'b#1.md', url: 'file:///D:/repo/b%231.md', isDir: false });
  expect(entries.find(e => e.name === '설계 문서')).toEqual(
    { name: '설계 문서', url: 'file:///D:/repo/%EC%84%A4%EA%B3%84%20%EB%AC%B8%EC%84%9C/', isDir: true });
});
test('빈 폴더는 빈 목록, 모르는 형식은 오류', () => {
  expect(parseListing(empty, 'file:///D:/repo/e/')).toEqual([]);
  expect(() => parseListing('<html></html>', 'file:///D:/')).toThrow(ListingFormatError);
});
test('폴더 먼저, .git 과 node_modules 는 뺀다', () =>
  expect(visibleEntries(parseListing(chrome159, 'file:///D:/repo/')).filter(e => ['.git', 'node_modules'].includes(e.name))).toEqual([]));
test('폴더가 먼저 오고, 숫자는 크기순이다', () => {
  const f = (name: string, isDir = false): Entry => ({ name, url: name, isDir });
  expect(visibleEntries([f('10.md'), f('2.MD'), f('a.ts'), f('z', true), f('.git', true), f('node_modules', true)]).map(e => e.name))
    .toEqual(['z', '2.MD', '10.md', 'a.ts']);
});

const tree = (dirs: Record<string, Entry[]>) => async (url: string) => dirs[url] ?? [];
const git = (dir: string, isDir: boolean): Entry => ({ name: '.git', url: `${dir}.git`, isDir });
test.each([true, false])('.git 이 폴더(%s)든 파일이든 루트를 찾는다', async isDir =>
  expect(await findRoot('file:///D:/r/docs/a.md', tree({ 'file:///D:/r/': [git('file:///D:/r/', isDir)] }))).toBe('file:///D:/r/'));
test('안쪽 저장소가 있으면 가까운 쪽', async () =>
  expect(await findRoot('file:///D:/r/sub/a.md', tree({
    'file:///D:/r/': [git('file:///D:/r/', true)], 'file:///D:/r/sub/': [git('file:///D:/r/sub/', false)],
  }))).toBe('file:///D:/r/sub/'));
test('드라이브 끝까지 없으면 null', async () => {
  const asked: string[] = [];
  expect(await findRoot('file:///D:/x/y/a.md', async url => (asked.push(url), []))).toBeNull();
  expect(asked).toEqual(['file:///D:/x/y/', 'file:///D:/x/', 'file:///D:/']);
});
