// node corpus.mjs <node_modules 폴더> <md 목록 파일>: 실제 문서에서 붙인 줄 번호의 글자가 원문 그 줄에 있는지 센다.
import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import './lines.js';
const MD = createRequire(process.argv[2] + '/x.js')('markdown-it');
const md = (MD.default ?? MD)({ html: true, linkify: true }).use(srcLines.plugin);
const un = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
// 화면 글자와 원문 표기 차이(엔티티, 백슬래시, URL 인코딩, 공백)는 줄 번호 오류가 아니므로 푼 뒤 비교한다.
const dec = s => s.replace(/(?:%[0-9a-f]{2})+/gi, x => { try { return decodeURIComponent(x); } catch { return x; } });
const norm = s => dec(md.utils.unescapeAll(s)).replace(/\s+/g, '');
let spelled = 0, files = 0, total = 0, bad = 0, badFiles = 0, front = 0, ms = 0, slow = [0]; const ex = [];
for (const f of readFileSync(process.argv[3], 'utf8').split(/\r?\n/).filter(Boolean)) {
  const raw = readFileSync(f, 'utf8'), src = srcLines.prepare(raw), L = src.split('\n'); files++;
  if (/^\uFEFF?---\r?\n/.test(raw)) front++;
  const t0 = performance.now(); const html = md.render(src); const d = performance.now() - t0; ms += d; if (d > slow[0]) slow = [d, L.length, f];
  let b0 = bad;
  for (const m of html.matchAll(/<span data-l="(\d*)">([^<]*)<\/span>/g)) {
    const s = un(m[2]).trim(); if (!s) continue; total++;
    if (!(L[m[1] - 1] ?? '').replace(/\t/g, '    ').includes(s.replace(/\t/g, '    '))) { if (norm(L[m[1] - 1] ?? '').includes(norm(s))) { spelled++; continue; } bad++; ex.push([f, m[1], s.slice(0, 60), (L[m[1] - 1] ?? '').slice(0, 90)]); }
  }
  if (bad > b0) badFiles++;
}
console.log({ files, front, total, spelled, bad, badFiles, renderMsTotal: Math.round(ms), slowest: slow });
for (const e of ex.filter((_, i) => i % Math.ceil(ex.length / 25) === 0)) console.log(e);
