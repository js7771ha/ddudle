import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const prismaTmpDirs = new Set<string>();

export function createTestDatabaseUrl(name: string) {
  const tempDir = mkdtempSync(join(tmpdir(), `ddudle-${name}-`));
  prismaTmpDirs.add(tempDir);
  return `file:${join(tempDir, `${name}.db`)}`;
}

export function prepareDatabase(databaseUrl: string) {
  const result = spawnSync(
    'pnpm',
    ['exec', 'prisma', 'db', 'push', '--force-reset', '--skip-generate'],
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
    throw new Error(`prisma db push failed\n${result.stdout}\n${result.stderr}`);
  }
}

export function cleanupDatabases() {
  for (const tempDir of prismaTmpDirs) {
    rmSync(tempDir, { force: true, recursive: true });
  }

  prismaTmpDirs.clear();
}
