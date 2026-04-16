import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from '@jest/globals';

const repoRoot = resolve(__dirname, '../../..');
const composeDefaults = {
  DATABASE_URL: 'mysql://ddudle:ddudle@mysql:3306/ddudle',
  INTERNAL_API_BASE_URL: 'http://api:3001',
  JWT_ACCESS_SECRET: 'change-me-access',
  JWT_REFRESH_SECRET: 'change-me-refresh',
  MYSQL_DATABASE: 'ddudle',
  MYSQL_USER: 'ddudle',
  MYSQL_PASSWORD: 'ddudle',
  MYSQL_ROOT_PASSWORD: 'root',
  MINIO_ROOT_USER: 'ddudle',
  MINIO_ROOT_PASSWORD: 'ddudle123',
  NEXT_PUBLIC_API_BASE_URL: '/api',
};
const dockerCliEnvKeys = [
  'DOCKER_CERT_PATH',
  'DOCKER_CONFIG',
  'DOCKER_CONTEXT',
  'DOCKER_HOST',
  'DOCKER_TLS_VERIFY',
  'HOME',
  'PATH',
  'TERM',
  'TMPDIR',
  'XDG_RUNTIME_DIR',
] as const;

function getDockerCliEnv() {
  return Object.fromEntries(
    dockerCliEnvKeys.flatMap((key) => {
      const value = process.env[key];
      return value === undefined ? [] : [[key, value]];
    }),
  );
}

function runDocker(args: string[], extraEnv: NodeJS.ProcessEnv = {}) {
  return spawnSync('docker', args, {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...getDockerCliEnv(),
      ...extraEnv,
    },
  });
}

function sleep(ms: number) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

async function waitForWebReady(containerName: string, hostPort: string) {
  const deadline = Date.now() + 30_000;
  let lastLogs = '';

  while (Date.now() < deadline) {
    const logsResult = runDocker(['logs', containerName, '--tail', '50']);
    lastLogs = `${logsResult.stdout}${logsResult.stderr}`;

    try {
      const response = await fetch(`http://127.0.0.1:${hostPort}`);
      const html = await response.text();

      if (response.ok && lastLogs.includes('Ready in')) {
        return { html, logs: lastLogs };
      }
    } catch {
      // The dev server may not be listening yet.
    }

    await sleep(1_000);
  }

  throw new Error(`web container did not become ready\n${lastLogs}`);
}

describe('compose services', () => {
  it('renders the compose stack from a clean checkout without leaking caller app env', () => {
    const result = runDocker(['compose', 'config'], {
      DATABASE_URL: 'mysql://poisoned:poisoned@bad-host:3306/bad-db',
      INTERNAL_API_BASE_URL: 'http://poisoned-api:3001',
      JWT_ACCESS_SECRET: 'poisoned-access',
      JWT_REFRESH_SECRET: 'poisoned-refresh',
      MYSQL_DATABASE: 'poisoned-db',
      MYSQL_USER: 'poisoned-user',
      MYSQL_PASSWORD: 'poisoned-password',
      MYSQL_ROOT_PASSWORD: 'poisoned-root',
      MINIO_ROOT_USER: 'poisoned-minio-user',
      MINIO_ROOT_PASSWORD: 'poisoned-minio-password',
      NEXT_PUBLIC_API_BASE_URL: 'https://poisoned-public-api.example.test',
    });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`DATABASE_URL: ${composeDefaults.DATABASE_URL}`);
    expect(result.stdout).toContain(
      `INTERNAL_API_BASE_URL: ${composeDefaults.INTERNAL_API_BASE_URL}`,
    );
    expect(result.stdout).toContain(`JWT_ACCESS_SECRET: ${composeDefaults.JWT_ACCESS_SECRET}`);
    expect(result.stdout).toContain(`JWT_REFRESH_SECRET: ${composeDefaults.JWT_REFRESH_SECRET}`);
    expect(result.stdout).toContain(`MYSQL_DATABASE: ${composeDefaults.MYSQL_DATABASE}`);
    expect(result.stdout).toContain(`MYSQL_USER: ${composeDefaults.MYSQL_USER}`);
    expect(result.stdout).toContain(`MYSQL_PASSWORD: ${composeDefaults.MYSQL_PASSWORD}`);
    expect(result.stdout).toContain(`MYSQL_ROOT_PASSWORD: ${composeDefaults.MYSQL_ROOT_PASSWORD}`);
    expect(result.stdout).toContain(`MINIO_ROOT_USER: ${composeDefaults.MINIO_ROOT_USER}`);
    expect(result.stdout).toContain(`MINIO_ROOT_PASSWORD: ${composeDefaults.MINIO_ROOT_PASSWORD}`);
    expect(result.stdout).toContain(
      `NEXT_PUBLIC_API_BASE_URL: ${composeDefaults.NEXT_PUBLIC_API_BASE_URL}`,
    );
    expect(result.stdout).not.toContain('mysql://poisoned:poisoned@bad-host:3306/bad-db');
    expect(result.stdout).not.toContain('http://poisoned-api:3001');
    expect(result.stdout).not.toContain('poisoned-access');
    expect(result.stdout).not.toContain('poisoned-refresh');
    expect(result.stdout).not.toContain('poisoned-db');
    expect(result.stdout).not.toContain('poisoned-user');
    expect(result.stdout).not.toContain('poisoned-password');
    expect(result.stdout).not.toContain('poisoned-root');
    expect(result.stdout).not.toContain('poisoned-minio-user');
    expect(result.stdout).not.toContain('poisoned-minio-password');
    expect(result.stdout).not.toContain('https://poisoned-public-api.example.test');
  });

  it(
    'builds the production web image and emits a real ready signal from the running container',
    async () => {
      const imageTag = `ddudle-web-infra-test:${Date.now()}`;
      const containerName = `ddudle-web-infra-test-${process.pid}-${Date.now()}`;

      try {
        const buildResult = runDocker(['build', '-f', 'apps/web/Dockerfile', '-t', imageTag, '.']);
        expect(buildResult.status).toBe(0);

        const runResult = runDocker(['run', '-d', '--rm', '--name', containerName, '-P', imageTag]);
        expect(runResult.status).toBe(0);

        const portResult = runDocker(['port', containerName, '3000/tcp']);
        expect(portResult.status).toBe(0);

        const hostPort = portResult.stdout.trim().split('\n')[0].split(':').pop();
        expect(hostPort).toBeTruthy();

        const { html, logs } = await waitForWebReady(containerName, hostPort!);
        expect(logs).toContain('next start --hostname 0.0.0.0 --port 3000');
        expect(logs).toContain('Ready in');
        expect(html).toContain('ddudle community platform');
      } finally {
        runDocker(['rm', '-f', containerName]);
        runDocker(['image', 'rm', '-f', imageTag]);
      }
    },
    120_000,
  );
});
