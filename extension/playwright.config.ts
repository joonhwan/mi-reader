import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: 'e2e', timeout: 20_000, expect: { timeout: 5_000 }, workers: 4, fullyParallel: true, reporter: 'line', maxFailures: 4 });
