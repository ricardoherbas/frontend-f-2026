import { defineConfig, devices } from '@playwright/test';

const baseURL =
  process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173';

const usarFrontendRemoto = Boolean(process.env.E2E_BASE_URL);

export default defineConfig({
  testDir: './src/test/e2e',
  testMatch: ['**/*.e2e.test.ts', '**/*.e2e.test.tsx'],
  fullyParallel: false,
  workers: 1,
  timeout: 180_000,
  reporter: 'list',
  use: {
    baseURL,
    headless: false,
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
  },
  ...(!usarFrontendRemoto && {
    webServer: {
      command: 'npm run dev -- --host 127.0.0.1',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  }),
});
