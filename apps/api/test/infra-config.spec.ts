import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';

describe('compose services', () => {
  it('defines the required platform services', () => {
    const compose = readFileSync('../../docker-compose.yml', 'utf8');

    for (const serviceName of ['nginx:', 'web:', 'api:', 'mysql:', 'redis:', 'minio:']) {
      expect(compose).toContain(serviceName);
    }
  });
});
