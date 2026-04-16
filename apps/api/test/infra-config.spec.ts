import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from '@jest/globals';

const repoRoot = resolve(__dirname, '../../..');

describe('compose services', () => {
  it('renders the compose stack from a clean checkout and exposes required services', () => {
    const result = spawnSync('docker', ['compose', 'config', '--services'], {
      cwd: repoRoot,
      encoding: 'utf8',
    });

    expect(result.status).toBe(0);
    expect(result.stdout.trim().split('\n').sort()).toEqual([
      'api',
      'minio',
      'mysql',
      'nginx',
      'redis',
      'web',
    ]);
  });

  it('starts Next with a direct hostname flag in the web container', () => {
    const dockerfile = readFileSync(resolve(repoRoot, 'apps/web/Dockerfile'), 'utf8');
    const commandMatch = dockerfile.match(/^CMD\s+(\[.*\])$/m);

    expect(commandMatch).not.toBeNull();
    expect(JSON.parse(commandMatch![1]) as string[]).toEqual([
      'pnpm',
      '--filter',
      '@ddudle/web',
      'dev',
      '--hostname',
      '0.0.0.0',
    ]);
  });
});
