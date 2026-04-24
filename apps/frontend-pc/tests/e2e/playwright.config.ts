import { defineConfig } from '@playwright/test';

const pcPort = 3000;
const mockApiPort = 3101;

export default defineConfig({
  testDir: __dirname,
  timeout: 45_000,
  fullyParallel: false,
  use: {
    baseURL: `http://127.0.0.1:${pcPort}`,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `node ${__dirname}/mock-api-server.mjs`,
      port: mockApiPort,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: 'pnpm run serve:e2e',
      cwd: `${__dirname}/../..`,
      port: pcPort,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        ...process.env,
        NEXT_PUBLIC_API_BASE_URL: `http://127.0.0.1:${mockApiPort}`,
      },
    },
  ],
});
