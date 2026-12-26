import { expect, test } from 'vitest';
import { decodeText } from '../src/files.ts';

test('UTF-8 은 BOM 을 떼고 읽는다', () =>
  expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0xea, 0xb0, 0x80]))).toBe('가'));
// Node 의 euc-kr 에는 CP949 확장 글자가 없다. 그 글자는 e2e/open.spec.ts 에서 본다.
test('UTF-8 이 아니면 CP949 로 읽는다', () =>
  expect(decodeText(new Uint8Array([0xb0, 0xa1]))).toBe('가'));
test('빈 파일', () => expect(decodeText(new Uint8Array())).toBe(''));
