import { describe, expect, it } from '@jest/globals';

describe('api workspace', () => {
  it('uses the scoped package name', async () => {
    const pkg = await import('../package.json');
    expect(pkg.name).toBe('@ddudle/api');
  });
});
