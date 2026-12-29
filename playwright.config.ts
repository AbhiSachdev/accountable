import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  fullyParallel: false,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    baseURL: 'http://localhost:5180',
  },
  webServer: [
    {
      name: 'api',
      command: 'uv run python -m backend.seed && uv run uvicorn backend.main:app --host 127.0.0.1 --port 8100',
      url: 'http://127.0.0.1:8100/docs',
      env: { ACCOUNTABLE_DB: 'data/e2e.db' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      name: 'web',
      command: 'npx vite --port 5180 --strictPort',
      cwd: 'frontend',
      url: 'http://localhost:5180',
      env: { ACCOUNTABLE_API_PORT: '8100', ACCOUNTABLE_VITE_CACHE: 'node_modules/.vite-e2e' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})
