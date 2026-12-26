import { expect, test } from 'vitest';
import { canonicalUrl, refPath } from '../src/paths.ts';

test('인코딩이 달라도 같은 주소가 된다', () => {
  const want = canonicalUrl("file:///D:/r/it's (1).md");
  expect(canonicalUrl('file:///d:/r/it%27s%20(1).md?x#L3')).toBe(want);
  expect(canonicalUrl('file:///D:/r/it%27s%20%281%29.md')).toBe(want);
});
test('폴더 주소의 끝 / 를 지킨다', () => expect(canonicalUrl('file:///d:/r/')).toBe('file:///D:/r/'));
test('망가진 % 인코딩도 오류 없이 다룬다', () => {
  expect(refPath('file:///D:/r/', 'file:///D:/r/100%.md')).toBe('100%.md');
  expect(refPath('file:///D:/r/', 'file:///D:/r/100%%EA%B0%80.md')).toBe('100%가.md');
});
test('이름에 든 # 과 % 를 지킨다', () => {
  expect(refPath('file:///D:/r/', 'file:///D:/r/docs/b%231.md')).toBe('docs/b#1.md');
  expect(refPath('file:///D:/r/', 'file:///D:/r/100%25.md')).toBe('100%.md');
});
test('루트가 없으면 절대 경로', () =>
  expect(refPath(null, 'file:///D:/x/%EA%B0%80.md')).toBe('D:/x/가.md'));
test('루트와 파일의 인코딩이 달라도 상대 경로가 나온다', () =>
  expect(refPath('file:///d:/%EA%B0%80/', 'file:///D:/가/a.md')).toBe('a.md'));
test('이름이 루트로 시작할 뿐인 옆 폴더는 절대 경로', () =>
  expect(refPath('file:///D:/r/', 'file:///D:/r2/a.md')).toBe('D:/r2/a.md'));
