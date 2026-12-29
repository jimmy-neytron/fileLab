import { defineConfig } from '@playwright/test';
const output = process.env.FILELAB_TEST_BUILD_DIR === 'dist-e2e' ? 'dist-e2e' : 'dist';
export default defineConfig({
  reporter: process.env.CI ? 'list' : 'dot',
  testDir: './tests/e2e', timeout: 120_000, workers: 1,
  use: { baseURL: 'http://127.0.0.1:4173', browserName: 'chromium', acceptDownloads: true, serviceWorkers: 'block', trace: 'retain-on-failure',
    launchOptions: process.env.FILELAB_TEST_CHROMIUM ? { executablePath: process.env.FILELAB_TEST_CHROMIUM } : {} },
  webServer: { command: `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --outDir ${output}`, url: 'http://127.0.0.1:4173', reuseExistingServer: !!process.env.FILELAB_TEST_REUSE_SERVER, timeout: 30_000 },
});
