import { defineConfig, devices } from '@playwright/test';

// Keep the usual CI port. Some Windows hosts reserve it even with no listener.
const port=Number(process.env.MATERIAL_TEST_PORT ?? 4382);
if (!Number.isInteger(port) || port<1024 || port>65535) throw Error('Invalid local test port');
const origin = 'http://127.0.0.1:'+port;
const root = (process.env.SITE_BASE || '/').replace(/\/$/, '') + '/';

export default defineConfig({
  testDir: './tests/e2e',
  // Keep per-test timings on hosted runs, including successful menu legs.
  reporter: 'list',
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
