import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('API 스크립트는 Prisma client 생성을 먼저 보장한다', () => {
  const pkg = JSON.parse(readFileSync(new URL('../apps/api/package.json', import.meta.url), 'utf8'));

  assert.equal(pkg.scripts['prisma:generate'], 'prisma generate');
  assert.match(pkg.scripts['start:dev'], /^pnpm prisma:generate && /);
  assert.match(pkg.scripts.build, /^pnpm prisma:generate && /);
  assert.match(pkg.scripts.test, /^pnpm prisma:generate && /);
  assert.match(pkg.scripts.typecheck, /^pnpm prisma:generate && /);
});
