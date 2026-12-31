import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://127.0.0.1:4321',
    channel: process.env.FAMILYOS_CHROME_CHANNEL,
  },
  webServer: {
    command: 'node ./node_modules/astro/bin/astro.mjs preview --ignore-lock --host 127.0.0.1 --port 4321',
    url: 'http://127.0.0.1:4321',
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
