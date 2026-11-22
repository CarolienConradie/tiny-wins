import { defineConfig, devices } from 'playwright/test';

export default defineConfig({
  testDir: './tests/e2e-demo',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? 'line' : 'list',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://127.0.0.1:19007',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run web -- --port 19007 --clear',
    url: 'http://127.0.0.1:19007',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      BROWSER: 'none',
      CI: '1',
      EXPO_NO_TELEMETRY: '1',
      EXPO_PUBLIC_DEMO: 'true',
    },
  },
});
