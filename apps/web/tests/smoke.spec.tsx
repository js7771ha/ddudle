import { describe, expect, it } from 'vitest';

describe('web workspace', () => {
  it('exports the web app package name', async () => {
    const pkg = await import('../package.json');
    expect(pkg.name).toBe('@ddudle/web');
  });
});
