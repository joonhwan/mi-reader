import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['scripts/corpus.test.ts'], environment: 'jsdom', testTimeout: 300_000 } });
