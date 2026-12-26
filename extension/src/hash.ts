import type { LineRange } from './types.ts';

/** `#L42`, `#L42-L45` 는 줄, 나머지는 제목 주소로 본다. */
export function parseHash(hash: string): { lines: LineRange } | { slug: string } | null {
  const text = hash.replace(/^#/, '');
  const line = /^L(\d+)(?:-L(\d+))?$/.exec(text);
  if (line) {
    const [a, b] = [Number(line[1]), Number(line[2] ?? line[1])];
    return a && b ? { lines: [Math.min(a, b), Math.max(a, b)] } : null;
  }
  if (!text) return null;
  try {
    return { slug: decodeURIComponent(text) };
  } catch {
    return { slug: text };
  }
}
