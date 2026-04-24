import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';

const workspaceRoot = resolve(__dirname, '../../../..');
const edgePort = 43020;
const upstreamRouterPort = 3000;
const pcPort = 3100;
const mobilePort = 3002;
const mockApiPort = 3102;

const upstreamRouterScript = [
  "const http=require('node:http');",
  `const targets={desktop:${pcPort},mobile:${mobilePort}};`,
  "const server=http.createServer((incomingMessage,serverResponse)=>{",
  "const site=incomingMessage.headers['x-ddudle-upstream-site']==='mobile'?'mobile':'desktop';",
  "const proxyRequest=http.request({hostname:'127.0.0.1',port:targets[site],path:incomingMessage.url,method:incomingMessage.method,headers:incomingMessage.headers},(proxyResponse)=>{",
  "serverResponse.writeHead(proxyResponse.statusCode??502,proxyResponse.headers);",
  "proxyResponse.pipe(serverResponse);",
  "});",
  "incomingMessage.pipe(proxyRequest);",
  "proxyRequest.on('error',(error)=>{",
  "serverResponse.writeHead(502,{'content-type':'text/plain; charset=utf-8'});",
  "serverResponse.end(String(error));",
  "});",
  "});",
  `server.listen(${upstreamRouterPort},'127.0.0.1');`,
].join('');

export default defineConfig({
  testDir: __dirname,
  timeout: 45_000,
  fullyParallel: false,
  use: {
    baseURL: `http://127.0.0.1:${mobilePort}`,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `node ${__dirname}/../../../frontend-pc/tests/e2e/mock-api-server.mjs`,
      port: mockApiPort,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        ...process.env,
        MOCK_API_PORT: String(mockApiPort),
      },
    },
    {
      command: `node -e ${JSON.stringify(upstreamRouterScript)}`,
      port: upstreamRouterPort,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `pnpm exec next build && pnpm exec next start --hostname 127.0.0.1 --port ${pcPort}`,
      cwd: resolve(__dirname, '../../../frontend-pc'),
      port: pcPort,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        ...process.env,
        NEXT_PUBLIC_API_BASE_URL: `http://127.0.0.1:${mockApiPort}`,
        INTERNAL_API_BASE_URL: `http://127.0.0.1:${mockApiPort}`,
      },
    },
    {
      command: 'pnpm run serve:e2e',
      cwd: resolve(__dirname, '../..'),
      port: mobilePort,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        ...process.env,
        NEXT_PUBLIC_API_BASE_URL: `http://127.0.0.1:${mockApiPort}`,
        INTERNAL_API_BASE_URL: `http://127.0.0.1:${mockApiPort}`,
      },
    },
    {
      command:
        'sh -lc "docker compose -f docker-compose.yml -f docker-compose.e2e.yml down --remove-orphans >/dev/null 2>&1 || true; exec docker compose -f docker-compose.yml -f docker-compose.e2e.yml run --rm --service-ports --no-deps nginx"',
      cwd: workspaceRoot,
      port: edgePort,
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
