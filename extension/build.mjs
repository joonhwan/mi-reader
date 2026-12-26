import { build } from 'esbuild';
import { cpSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
await build({
  entryPoints: ['src/main.ts', 'src/background.ts'],
  outdir: 'dist', bundle: true, format: 'iife', target: 'chrome120', charset: 'utf8', minify: true, legalComments: 'linked',
});
cpSync('static', 'dist', { recursive: true });
cpSync('node_modules/mermaid/dist/mermaid.min.js', 'dist/mermaid.min.js');
