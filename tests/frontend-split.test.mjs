import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('루트 워크스페이스가 apps와 packages를 모두 포함한다', () => {
  const workspace = readFileSync(new URL('../pnpm-workspace.yaml', import.meta.url), 'utf8');

  assert.match(workspace, /apps\/\*/);
  assert.match(workspace, /packages\/\*/);
});

test('루트 스크립트가 PC와 모바일 앱을 각각 제어한다', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

  assert.equal(pkg.scripts['dev:pc'], 'pnpm --filter @ddudle/frontend-pc dev');
  assert.equal(pkg.scripts['dev:mobile'], 'pnpm --filter @ddudle/frontend-mobile dev');
  assert.equal(pkg.scripts['build:pc'], 'pnpm --filter @ddudle/frontend-pc build');
  assert.equal(pkg.scripts['build:mobile'], 'pnpm --filter @ddudle/frontend-mobile build');
  assert.equal(pkg.scripts['test:pc'], 'pnpm --filter @ddudle/frontend-pc test');
  assert.equal(pkg.scripts['test:mobile'], 'pnpm --filter @ddudle/frontend-mobile test');
  assert.equal(pkg.scripts.test, 'pnpm --filter @ddudle/api test && pnpm test:pc && pnpm test:mobile');
});

test('도커 컴포즈가 pc/mobile 서비스를 따로 노출한다', () => {
  const compose = readFileSync(new URL('../docker-compose.yml', import.meta.url), 'utf8');

  assert.match(compose, /^  frontend-pc:/m);
  assert.match(compose, /^  frontend-mobile:/m);
  assert.doesNotMatch(compose, /^  web:/m);
});

test('Nginx가 www와 m 도메인을 각각 다른 업스트림으로 프록시한다', () => {
  const nginx = readFileSync(new URL('../docker/nginx/default.conf', import.meta.url), 'utf8');

  assert.match(nginx, /server_name www\.example\.com/);
  assert.match(nginx, /server_name m\.example\.com/);
  assert.match(nginx, /^\s*proxy_pass http:\/\/frontend_pc:3000;$/m);
  assert.match(nginx, /^\s*proxy_pass http:\/\/frontend_mobile:3000;$/m);
  assert.doesNotMatch(nginx, /^\s*#\s*proxy_pass http:\/\/frontend_pc:3000;$/m);
  assert.doesNotMatch(nginx, /^\s*#\s*proxy_pass http:\/\/frontend_mobile:3000;$/m);
});
