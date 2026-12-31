import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.FAMILYOS_TEST_PORT ?? 4321);
const baseURL = 'http://127.0.0.1:' + port;

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    channel: process.env.FAMILYOS_CHROME_CHANNEL,
  },
  webServer: {
    command: 'node ./node_modules/astro/bin/astro.mjs preview --ignore-lock --host 127.0.0.1 --port ' + port,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
