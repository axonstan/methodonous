import { defineConfig, devices } from '@playwright/test';

// Playwright probes both Caddy builds on loopback, even when the shell uses a proxy.
process.env.no_proxy = [process.env.no_proxy || process.env.NO_PROXY, '127.0.0.1'].filter(Boolean).join(',');

export default defineConfig({
  testDir: 'e2e',
  testIgnore: 'fixtures/**',
  use: { baseURL: 'http://127.0.0.1:4173' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Software WebGL, so the 3D world works without a GPU.
        launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
      },
    },
  ],
  webServer: {
    command: 'bash scripts/e2e-serve.sh',
    url: 'http://127.0.0.1:4173/ru',
    reuseExistingServer: false,
    timeout: 300_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 15_000 },
  },
});
