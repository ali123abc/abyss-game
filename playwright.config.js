import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.PORT) || 4173;

export default defineConfig({
  testDir: 'tests/browser',
  timeout: 180_000,                    // there is no graphics card on the checking machine, so drawing is slow
  expect: { timeout: 30_000 },
  forbidOnly: !!process.env.CI,
  retries: 0,                          // a check that only passes sometimes should be fixed, not hidden
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    actionTimeout: 30_000,
    baseURL: `http://localhost:${PORT}/abyss-game/`,
    viewport: { width: 960, height: 600 },
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: { command: 'node tests/server.js', env: { PORT: String(PORT) }, url: `http://localhost:${PORT}/abyss-game/`, reuseExistingServer: !process.env.CI },
});
