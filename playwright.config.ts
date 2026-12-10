import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const baseURL = 'http://localhost:3000';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 70_000,
  expect: { timeout: 10_000 },
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'publico', testMatch: 'public.spec.ts', use: { ...devices['Desktop Chrome'] } },
    { name: 'mvp', testMatch: 'mvp.spec.ts', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3000',
    url: baseURL,
    env: { APP_URL: baseURL },
    reuseExistingServer: false,
    timeout: 90_000,
  },
});
