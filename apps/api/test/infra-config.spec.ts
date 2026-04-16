import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from '@jest/globals';

const repoRoot = resolve(__dirname, '../../..');
const composeDefaults = {
  DATABASE_URL: 'mysql://ddudle:ddudle@mysql:3306/ddudle',
  JWT_ACCESS_SECRET: 'change-me-access',
  JWT_REFRESH_SECRET: 'change-me-refresh',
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

function runDocker(args: string[]) {
  return spawnSync('docker', args, {
    cwd: repoRoot,
    encoding: 'utf8',
    env: getDockerCliEnv(),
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
    const originalEnv = {
      DATABASE_URL: process.env.DATABASE_URL,
      JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
      JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
    };

    process.env.DATABASE_URL = 'mysql://poisoned:poisoned@bad-host:3306/bad-db';
    process.env.JWT_ACCESS_SECRET = 'poisoned-access';
    process.env.JWT_REFRESH_SECRET = 'poisoned-refresh';

    const result = runDocker(['compose', 'config']);

    if (originalEnv.DATABASE_URL === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalEnv.DATABASE_URL;
    }

    if (originalEnv.JWT_ACCESS_SECRET === undefined) {
      delete process.env.JWT_ACCESS_SECRET;
    } else {
      process.env.JWT_ACCESS_SECRET = originalEnv.JWT_ACCESS_SECRET;
    }

    if (originalEnv.JWT_REFRESH_SECRET === undefined) {
      delete process.env.JWT_REFRESH_SECRET;
    } else {
      process.env.JWT_REFRESH_SECRET = originalEnv.JWT_REFRESH_SECRET;
    }

    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`DATABASE_URL: ${composeDefaults.DATABASE_URL}`);
    expect(result.stdout).toContain(`JWT_ACCESS_SECRET: ${composeDefaults.JWT_ACCESS_SECRET}`);
    expect(result.stdout).toContain(`JWT_REFRESH_SECRET: ${composeDefaults.JWT_REFRESH_SECRET}`);
    expect(result.stdout).not.toContain('mysql://poisoned:poisoned@bad-host:3306/bad-db');
    expect(result.stdout).not.toContain('poisoned-access');
    expect(result.stdout).not.toContain('poisoned-refresh');
  });

  it(
    'builds the web image and emits a real ready signal from the running container',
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
        expect(logs).toContain('next dev --hostname 0.0.0.0');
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
