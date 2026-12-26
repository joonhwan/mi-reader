import { build } from 'esbuild';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
await build({
  entryPoints: ['src/main.ts', 'src/gate.ts', 'src/background.ts', 'src/help.ts'],
  outdir: 'dist', bundle: true, format: 'iife', target: 'chrome120', charset: 'utf8', minify: true, legalComments: 'linked', loader: { '.svg': 'text' },
});
cpSync('static', 'dist', { recursive: true });
// 버전은 package.json 에만 적는다.
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
writeFileSync('dist/manifest.json', readFileSync('static/manifest.json', 'utf8').replace('"version": "0.0.0"', `"version": "${version}"`));
cpSync('node_modules/mermaid/dist/mermaid.min.js', 'dist/mermaid.min.js');
