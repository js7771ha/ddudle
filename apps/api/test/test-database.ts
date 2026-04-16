import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

const mysqlContainers = new Set<string>();

type MySqlTestDatabase = {
  containerName: string;
  databaseUrl: string;
};

export function createTestDatabaseUrl(name: string): MySqlTestDatabase {
  const suffix = randomUUID().slice(0, 8);
  const containerName = `ddudle-${name}-${suffix}`;
  const databaseName = `ddudle_${name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${suffix}`;

  const runResult = spawnSync(
    'docker',
    [
      'run',
      '-d',
      '--name',
      containerName,
      '--tmpfs',
      '/var/lib/mysql:rw,size=512m',
      '-e',
      `MYSQL_DATABASE=${databaseName}`,
      '-e',
      'MYSQL_USER=ddudle',
      '-e',
      'MYSQL_PASSWORD=ddudle',
      '-e',
      'MYSQL_ROOT_PASSWORD=root',
      '-p',
      '127.0.0.1::3306',
      'mysql:8.4',
      '--character-set-server=utf8mb4',
      '--collation-server=utf8mb4_unicode_ci',
    ],
    {
      encoding: 'utf8',
    },
  );

  if (runResult.status !== 0) {
    throw new Error(`docker run failed\n${runResult.stdout}\n${runResult.stderr}`);
  }

  mysqlContainers.add(containerName);
  waitForMySql(containerName);

  const portResult = spawnSync('docker', ['port', containerName, '3306/tcp'], {
    encoding: 'utf8',
  });

  if (portResult.status !== 0) {
    throw new Error(`docker port failed\n${portResult.stdout}\n${portResult.stderr}`);
  }

  const hostPort = portResult.stdout.trim().split('\n')[0]?.split(':').pop();
  if (!hostPort) {
    throw new Error(`could not resolve mysql host port\n${portResult.stdout}`);
  }

  return {
    containerName,
    databaseUrl: `mysql://ddudle:ddudle@127.0.0.1:${hostPort}/${databaseName}`,
  };
}

export function prepareDatabase(databaseUrl: string) {
  const result = spawnSync(
    'pnpm',
    ['exec', 'prisma', 'migrate', 'deploy'],
    {
      cwd: join(__dirname, '..'),
      encoding: 'utf8',
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
      },
    },
  );

  if (result.status !== 0) {
    throw new Error(`prisma migrate deploy failed\n${result.stdout}\n${result.stderr}`);
  }
}

export function cleanupDatabases() {
  for (const containerName of mysqlContainers) {
    spawnSync('docker', ['rm', '-f', containerName], {
      encoding: 'utf8',
    });
  }

  mysqlContainers.clear();
}

function waitForMySql(containerName: string) {
  const deadline = Date.now() + 60_000;
  let attempt = 0;
  let lastOutput = '';

  while (Date.now() < deadline) {
    attempt += 1;
    const status = readContainerStatus(containerName);

    if (status === 'exited' || status === 'dead') {
      const logsResult = spawnSync('docker', ['logs', containerName], {
        encoding: 'utf8',
      });

      throw new Error(
        `mysql container exited before becoming ready: ${containerName}\n` +
          `${logsResult.stdout}${logsResult.stderr}`.trim(),
      );
    }

    if (status !== 'running') {
      sleep(Math.min(1_000, attempt * 100));
      continue;
    }

    const pingResult = spawnSync(
      'docker',
      ['exec', containerName, 'mysqladmin', 'ping', '-h', '127.0.0.1', '-uroot', '-proot'],
      {
        encoding: 'utf8',
      },
    );

    lastOutput = `${pingResult.stdout}${pingResult.stderr}`.trim();
    if (pingResult.status === 0) {
      return;
    }

    sleep(Math.min(1_000, attempt * 100));
  }

  throw new Error(
    `mysql container did not become ready: ${containerName}\nlast output:\n${lastOutput || '(no output)'}`,
  );
}

function readContainerStatus(containerName: string) {
  const inspectResult = spawnSync(
    'docker',
    ['inspect', '--format', '{{.State.Status}}', containerName],
    {
      encoding: 'utf8',
    },
  );

  if (inspectResult.status !== 0) {
    return '';
  }

  return inspectResult.stdout.trim();
}

function sleep(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
