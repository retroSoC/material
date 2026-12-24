import { defineConfig, devices } from '@playwright/test';

const origin = 'http://127.0.0.1:4382';
const root = (process.env.SITE_BASE || '/').replace(/\/$/, '') + '/';

export default defineConfig({
  testDir: './tests/e2e',
  retries: 0,
  workers: 2,
  use: {
    baseURL: origin + root,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    contextOptions: { reducedMotion: 'reduce' },
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { ...devices['Pixel 5'] } },
  ],
  globalSetup: './tests/e2e/preview.ts',
});
