// @vitest-environment node
import { expect, test } from 'vitest';
import { parseHash } from '../src/hash.ts';

test.each([
  ['#L42', { lines: [42, 42] }], ['#L42-L45', { lines: [42, 45] }], ['#L45-L42', { lines: [42, 45] }],
  ['#L0', null], ['', null], ['#', null], ['#%EC%A0%9C%EB%AA%A9', { slug: '제목' }], ['#%', { slug: '%' }],
])('%s', (hash, want) => expect(parseHash(hash)).toEqual(want));
