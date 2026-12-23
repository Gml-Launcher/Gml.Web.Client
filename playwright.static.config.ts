import { defineConfig } from '@playwright/test';

const baseURL = process.env.STATIC_URL || 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: 'tests',
  use: {
    screenshot: 'on',
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: process.env.STATIC_URL
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --strictPort',
        url: baseURL,
      },
});
