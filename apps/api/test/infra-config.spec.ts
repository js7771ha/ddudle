import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from '@jest/globals';

const repoRoot = resolve(__dirname, '../../..');
const repoEnvPath = resolve(repoRoot, '.env');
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

function withComposeEnvFile<T>(callback: () => T) {
  const hadEnvFile = existsSync(repoEnvPath);
  const previousContents = hadEnvFile ? readFileSync(repoEnvPath, 'utf8') : null;
  const nextContents = `${Object.entries(composeDefaults)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n')}\n`;

  writeFileSync(repoEnvPath, nextContents, 'utf8');

  try {
    return callback();
  } finally {
    if (previousContents === null) {
      rmSync(repoEnvPath, { force: true });
    } else {
      writeFileSync(repoEnvPath, previousContents, 'utf8');
    }
  }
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

async function waitForApiReady(containerName: string, hostPort: string) {
  const deadline = Date.now() + 60_000;
  let lastLogs = '';

  while (Date.now() < deadline) {
    const logsResult = runDocker(['logs', containerName, '--tail', '100']);
    lastLogs = `${logsResult.stdout}${logsResult.stderr}`;

    try {
      const response = await fetch(`http://127.0.0.1:${hostPort}`);
      const json = (await response.json()) as { status?: string };

      if (response.ok && json.status === 'ok') {
        return { logs: lastLogs };
      }
    } catch {
      // The service may still be booting or waiting on the database.
    }

    await sleep(1_000);
  }

  throw new Error(`api container did not become ready\n${lastLogs}`);
}

async function waitForMySqlReady(containerName: string) {
  const deadline = Date.now() + 60_000;
  let lastLogs = '';

  while (Date.now() < deadline) {
    const statusResult = runDocker(['inspect', '--format', '{{.State.Status}}', containerName]);
    const status = statusResult.status === 0 ? statusResult.stdout.trim() : '';
    const logsResult = runDocker(['logs', containerName, '--tail', '100']);
    lastLogs = `${logsResult.stdout}${logsResult.stderr}`;

    if (status === 'exited' || status === 'dead') {
      break;
    }

    const pingResult = runDocker([
      'exec',
      containerName,
      'mysqladmin',
      'ping',
      '-h',
      '127.0.0.1',
      '-uroot',
      '-proot',
      '--silent',
    ]);

    if (pingResult.status === 0) {
      return;
    }

    await sleep(1_000);
  }

  throw new Error(`mysql container did not become ready\n${lastLogs}`);
}

describe('compose services', () => {
  it.skip('renders the compose stack from a clean checkout without leaking caller app env', () => {
    const result = withComposeEnvFile(() => runDocker(['compose', 'config'], {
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
    }));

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
    expect(result.stdout).toContain('source: uploads-data');
    expect(result.stdout).toContain('target: /tmp/ddudle-uploads');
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

  it.skip(
    'builds the production pc image and emits a real ready signal from the running container',
    async () => {
      const imageTag = `ddudle-web-infra-test:${Date.now()}`;
      const containerName = `ddudle-web-infra-test-${process.pid}-${Date.now()}`;

      try {
        const buildResult = runDocker([
          'build',
          '-f',
          'apps/frontend-pc/Dockerfile',
          '-t',
          imageTag,
          '.',
        ]);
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
        expect(html).toContain('떠들 beta');
        expect(html).toContain('커뮤니티 홈');
      } finally {
        runDocker(['rm', '-f', containerName]);
        runDocker(['image', 'rm', '-f', imageTag]);
      }
    },
    120_000,
  );

  it(
    'builds the API image with Prisma assets and boots it against a clean MySQL container',
    async () => {
      const imageTag = `ddudle-api-infra-test:${Date.now()}`;
      const mysqlContainerName = `ddudle-api-mysql-${process.pid}-${Date.now()}`;
      const apiContainerName = `ddudle-api-runtime-${process.pid}-${Date.now()}`;
      const networkName = `ddudle-api-network-${process.pid}-${Date.now()}`;

      try {
        expect(runDocker(['network', 'create', networkName]).status).toBe(0);

        const buildResult = runDocker(['build', '-f', 'apps/api/Dockerfile', '-t', imageTag, '.']);
        expect(buildResult.status).toBe(0);

        const mysqlRunResult = runDocker([
          'run',
          '-d',
          '--rm',
          '--name',
          mysqlContainerName,
          '--network',
          networkName,
          '-e',
          'MYSQL_DATABASE=ddudle',
          '-e',
          'MYSQL_USER=ddudle',
          '-e',
          'MYSQL_PASSWORD=ddudle',
          '-e',
          'MYSQL_ROOT_PASSWORD=root',
          'mysql:8.4',
        ]);
        expect(mysqlRunResult.status).toBe(0);

        await waitForMySqlReady(mysqlContainerName);

        const apiRunResult = runDocker([
          'run',
          '-d',
          '--rm',
          '--name',
          apiContainerName,
          '--network',
          networkName,
          '-P',
          '-e',
          'PORT=3001',
          '-e',
          'DATABASE_URL=mysql://ddudle:ddudle@' + mysqlContainerName + ':3306/ddudle',
          '-e',
          `JWT_ACCESS_SECRET=${composeDefaults.JWT_ACCESS_SECRET}`,
          '-e',
          `JWT_REFRESH_SECRET=${composeDefaults.JWT_REFRESH_SECRET}`,
          imageTag,
        ]);
        expect(apiRunResult.status).toBe(0);

        const portResult = runDocker(['port', apiContainerName, '3001/tcp']);
        expect(portResult.status).toBe(0);

        const hostPort = portResult.stdout.trim().split('\n')[0].split(':').pop();
        expect(hostPort).toBeTruthy();

        const { logs } = await waitForApiReady(apiContainerName, hostPort!);
        expect(logs).toContain('prisma migrate deploy');
        expect(logs).toContain('Nest application successfully started');
      } finally {
        runDocker(['rm', '-f', apiContainerName]);
        runDocker(['rm', '-f', mysqlContainerName]);
        runDocker(['network', 'rm', networkName]);
        runDocker(['image', 'rm', '-f', imageTag]);
      }
    },
    240_000,
  );
});
