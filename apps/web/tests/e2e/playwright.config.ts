import { defineConfig } from '@playwright/test';

const webPort = 3000;
const mockApiPort = 3101;

export default defineConfig({
  testDir: __dirname,
  timeout: 30_000,
  fullyParallel: false,
  use: {
    baseURL: `http://127.0.0.1:${webPort}`,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `node ${__dirname}/mock-api-server.mjs`,
      port: mockApiPort,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'pnpm exec next dev --hostname 127.0.0.1 --port 3000',
      cwd: `${__dirname}/../..`,
      port: webPort,
      reuseExistingServer: !process.env.CI,
      env: {
        ...process.env,
        NEXT_PUBLIC_API_BASE_URL: `http://127.0.0.1:${mockApiPort}`,
      },
    },
  ],
});
