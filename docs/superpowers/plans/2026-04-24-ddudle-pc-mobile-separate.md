# DDudle PC / Mobile 프런트 완전 분리 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 단일 `apps/web` 프런트를 `apps/frontend-pc`와 `apps/frontend-mobile` 두 앱으로 분리하고, 동일 API 서버와 공유 세션을 유지한 채 독립 빌드/배포/도메인 운영 구조를 완성한다.

**Architecture:** 현재 `apps/web`는 PC 기준 앱으로 승격하고, 모바일 전용 앱을 새로 만든다. 비주얼 없는 공통 로직은 `packages/shared-*`로 추출하고, `www`/`m` 도메인 판정은 Nginx와 각 앱 `middleware.ts`의 이중 방어로 처리한다. 공개 페이지는 SSR/ISR 중심으로, 회원 기능은 서버 셸과 클라이언트 상호작용을 조합한다.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Vitest, Playwright, pnpm workspace, Docker Compose, Nginx

---

### Task 1: 워크스페이스 분리 계약을 먼저 테스트로 고정

**Files:**
- Create: `tests/frontend-split.test.mjs`
- Modify: `package.json`
- Modify: `pnpm-workspace.yaml`
- Modify: `docker-compose.yml`
- Modify: `docker/nginx/default.conf`
- Test: `tests/frontend-split.test.mjs`

- [ ] **Step 1: 워크스페이스/도커 분리 계약 테스트를 먼저 작성한다**

```js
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
  assert.match(nginx, /proxy_pass http:\/\/frontend_pc:3000/);
  assert.match(nginx, /proxy_pass http:\/\/frontend_mobile:3000/);
});
```

- [ ] **Step 2: 새 계약 테스트가 실제로 실패하는지 확인한다**

Run: `node --test tests/frontend-split.test.mjs`
Expected: FAIL with missing `packages/*`, missing `dev:pc` / `dev:mobile`, and missing `frontend-pc` / `frontend-mobile` service names

- [ ] **Step 3: 루트 워크스페이스와 스크립트 계약을 맞춘다**

```json
{
  "scripts": {
    "dev:pc": "pnpm --filter @ddudle/frontend-pc dev",
    "dev:mobile": "pnpm --filter @ddudle/frontend-mobile dev",
    "dev:api": "pnpm --filter @ddudle/api start:dev",
    "build:pc": "pnpm --filter @ddudle/frontend-pc build",
    "build:mobile": "pnpm --filter @ddudle/frontend-mobile build",
    "build": "pnpm -r build",
    "test:pc": "pnpm --filter @ddudle/frontend-pc test",
    "test:mobile": "pnpm --filter @ddudle/frontend-mobile test",
    "test": "pnpm --filter @ddudle/api test && pnpm test:pc && pnpm test:mobile",
    "typecheck": "pnpm -r typecheck"
  }
}
```

```yaml
packages:
  - apps/*
  - packages/*
```

- [ ] **Step 4: 도커/프록시 계약을 새 앱 이름 기준으로 바꾼다**

```yaml
services:
  nginx:
    depends_on:
      - frontend-pc
      - frontend-mobile
      - api

  frontend-pc:
    build:
      context: .
      dockerfile: apps/frontend-pc/Dockerfile
    env_file:
      - apps/frontend-pc/.env.example
    expose:
      - "3000"

  frontend-mobile:
    build:
      context: .
      dockerfile: apps/frontend-mobile/Dockerfile
    env_file:
      - apps/frontend-mobile/.env.example
    expose:
      - "3000"
```

```nginx
upstream frontend_pc {
  server frontend-pc:3000;
}

upstream frontend_mobile {
  server frontend-mobile:3000;
}

server {
  listen 80;
  server_name www.example.com;

  location / {
    proxy_pass http://frontend_pc;
  }
}

server {
  listen 80;
  server_name m.example.com;

  location / {
    proxy_pass http://frontend_mobile;
  }
}
```

- [ ] **Step 5: 계약 테스트를 다시 돌려서 통과시키고 커밋한다**

Run: `node --test tests/frontend-split.test.mjs`
Expected: PASS

```bash
git add tests/frontend-split.test.mjs package.json pnpm-workspace.yaml docker-compose.yml docker/nginx/default.conf
git commit -m "test: lock the split frontend workspace contract"
```

### Task 2: 기존 `apps/web`를 `frontend-pc`로 승격하고 PC 앱 계약을 고정

**Files:**
- Create: `apps/frontend-pc/package.json`
- Create: `apps/frontend-pc/next.config.mjs`
- Create: `apps/frontend-pc/tsconfig.json`
- Create: `apps/frontend-pc/Dockerfile`
- Create: `apps/frontend-pc/.env.example`
- Create: `apps/frontend-pc/tests/smoke.spec.tsx`
- Modify: `apps/frontend-pc/app/layout.tsx`
- Modify: `apps/frontend-pc/tests/public-pages.spec.tsx`
- Modify: `apps/frontend-pc/tests/e2e/playwright.config.ts`
- Delete: `apps/web/**` after move
- Test: `apps/frontend-pc/tests/smoke.spec.tsx`

- [ ] **Step 1: PC 앱 패키지/스모크 테스트를 먼저 만든다**

```json
{
  "name": "@ddudle/frontend-pc",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "test": "vitest run --exclude tests/e2e/**/*.spec.ts",
    "test:e2e": "playwright test --config=tests/e2e/playwright.config.ts",
    "typecheck": "tsc --noEmit && tsc --noEmit -p tests/e2e/tsconfig.json"
  }
}
```

```ts
import { describe, expect, it } from 'vitest';

describe('frontend-pc package contract', () => {
  it('PC 앱 메타데이터를 유지한다', async () => {
    const mod = await import('../app/layout');

    expect(mod.metadata.title).toContain('떠들');
    expect(mod.metadata.description).toContain('커뮤니티');
  });
});
```

- [ ] **Step 2: 새 PC 스모크 테스트가 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- smoke.spec.tsx`
Expected: FAIL with unknown workspace package `@ddudle/frontend-pc`

- [ ] **Step 3: 기존 `apps/web`를 PC 앱 경로로 옮기고 패키지 경로를 정리한다**

```bash
mv apps/web apps/frontend-pc
```

```js
const nextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
```

```dockerfile
FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/frontend-pc/package.json apps/frontend-pc/package.json
RUN pnpm install --frozen-lockfile

COPY apps/frontend-pc apps/frontend-pc
WORKDIR /app/apps/frontend-pc
RUN pnpm build

CMD ["pnpm", "start"]
```

- [ ] **Step 4: PC 앱 내부 식별자를 새 이름과 경로로 맞춘다**

```ts
export const metadata = {
  title: '떠들 (ddudle) - PC',
  description: '떠들 PC 웹 프런트엔드',
};
```

```ts
use: {
  baseURL: 'http://127.0.0.1:3000',
  viewport: { width: 1440, height: 1200 },
}
```

- [ ] **Step 5: PC 앱 테스트를 다시 돌리고 커밋한다**

Run: `pnpm --filter @ddudle/frontend-pc test`
Expected: PASS

```bash
git add apps/frontend-pc
git commit -m "feat: promote the current web app into frontend-pc"
```

### Task 3: 공유 패키지로 타입/API/인증/설정 코어를 추출

**Files:**
- Create: `packages/shared-types/package.json`
- Create: `packages/shared-types/src/api.ts`
- Create: `packages/shared-types/src/auth.ts`
- Create: `packages/shared-config/package.json`
- Create: `packages/shared-config/src/domains.ts`
- Create: `packages/shared-config/src/env.ts`
- Create: `packages/shared-auth/package.json`
- Create: `packages/shared-auth/src/cookies.ts`
- Create: `packages/shared-api/package.json`
- Create: `packages/shared-api/src/client.ts`
- Create: `packages/shared-api/src/board.ts`
- Create: `packages/shared-theme/package.json`
- Create: `packages/shared-theme/src/tokens.css`
- Modify: `apps/frontend-pc/lib/api.ts`
- Modify: `apps/frontend-pc/lib/auth.ts`
- Test: `packages/shared-api/src/client.test.ts`
- Test: `packages/shared-auth/src/cookies.test.ts`

- [ ] **Step 1: 공유 코어의 기대 동작을 먼저 테스트로 고정한다**

```ts
import { describe, expect, it } from 'vitest';
import { buildSessionCookieOptions, buildSitePreferenceCookieOptions } from './cookies';

describe('공유 쿠키 설정', () => {
  it('세션 쿠키는 .example.com 범위의 HttpOnly 쿠키다', () => {
    expect(buildSessionCookieOptions()).toMatchObject({
      domain: '.example.com',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
    });
  });

  it('사이트 전환 쿠키는 JS에서 쓸 수 있다', () => {
    expect(buildSitePreferenceCookieOptions()).toMatchObject({
      domain: '.example.com',
      httpOnly: false,
      secure: true,
      sameSite: 'lax',
      path: '/',
    });
  });
});
```

```ts
import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './client';

describe('공유 API 클라이언트', () => {
  it('서버 쿠키 헤더를 그대로 전달한다', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });

    vi.stubGlobal('fetch', fetchMock);

    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      cookieHeader: 'auth_session=abc',
    });

    await client.get('/auth/me');

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/auth/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          cookie: 'auth_session=abc',
        }),
      }),
    );
  });
});
```

- [ ] **Step 2: 공유 패키지 테스트가 먼저 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/shared-auth test && pnpm --filter @ddudle/shared-api test`
Expected: FAIL with missing packages and missing test scripts

- [ ] **Step 3: 공유 타입/설정/인증 패키지를 만든다**

```json
{
  "name": "@ddudle/shared-theme",
  "private": true,
  "exports": {
    "./tokens.css": "./src/tokens.css"
  }
}
```

```ts
export type SessionUser = {
  id: string;
  nickname: string;
  status: 'pending_verification' | 'active' | 'suspended';
  permissions: string[];
};

export type PublicBoardSummary = {
  slug: string;
  name: string;
  sortOrder: number;
  readRule: 'PUBLIC';
  writeRule: 'VERIFIED_MEMBER';
  identityMode: 'NICKNAME' | 'PUBLIC_ANONYMOUS' | 'REAL_NAME';
};
```

```ts
export const SITE_DOMAINS = {
  pc: 'https://www.example.com',
  mobile: 'https://m.example.com',
  api: 'https://api.example.com',
} as const;
```

```css
:root {
  --color-primary: #4f46e5;
  --color-accent: #f59e0b;
  --color-sub-accent: #10b981;
  --color-text: #111827;
  --primary: var(--color-primary);
  --popular: var(--color-accent);
  --activity: var(--color-sub-accent);
  --text-primary: var(--color-text);
}
```

```ts
export function buildSessionCookieOptions() {
  return {
    domain: '.example.com',
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'lax' as const,
  };
}

export function buildSitePreferenceCookieOptions() {
  return {
    domain: '.example.com',
    path: '/',
    httpOnly: false,
    secure: true,
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 24 * 30,
  };
}
```

- [ ] **Step 4: 공유 API 클라이언트를 만들고 PC 앱이 그것을 사용하게 바꾼다**

```ts
export function createApiClient(options: {
  baseUrl: string;
  cookieHeader?: string;
  headers?: Record<string, string>;
}) {
  const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(`${options.baseUrl}${path}`, {
      ...init,
      headers: {
        'content-type': 'application/json',
        ...(options.cookieHeader ? { cookie: options.cookieHeader } : {}),
        ...(options.headers ?? {}),
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      throw new Error(`API 요청 실패: ${path} (${response.status})`);
    }

    return response.json() as Promise<T>;
  };

  return {
    get: <T>(path: string, init?: RequestInit) => request<T>(path, { ...init, method: 'GET' }),
    post: <T>(path: string, body?: unknown, init?: RequestInit) =>
      request<T>(path, {
        ...init,
        method: 'POST',
        body: body ? JSON.stringify(body) : undefined,
      }),
  };
}
```

```ts
import { createApiClient } from '@ddudle/shared-api/client';
import { SITE_DOMAINS } from '@ddudle/shared-config/domains';

export function getPublicBoards(cookieHeader?: string) {
  return createApiClient({ baseUrl: SITE_DOMAINS.api, cookieHeader }).get('/boards');
}
```

- [ ] **Step 5: 공유 패키지 테스트와 PC 회귀 테스트를 돌리고 커밋한다**

Run: `pnpm --filter @ddudle/shared-auth test && pnpm --filter @ddudle/shared-api test && pnpm --filter @ddudle/frontend-pc test -- auth-guard.spec.tsx public-pages.spec.tsx`
Expected: PASS

```bash
git add packages apps/frontend-pc/lib
git commit -m "refactor: extract shared frontend core packages"
```

### Task 4: 모바일 전용 앱 골격과 핵심 공개 화면을 만든다

**Files:**
- Create: `apps/frontend-mobile/package.json`
- Create: `apps/frontend-mobile/next.config.mjs`
- Create: `apps/frontend-mobile/tsconfig.json`
- Create: `apps/frontend-mobile/Dockerfile`
- Create: `apps/frontend-mobile/.env.example`
- Create: `apps/frontend-mobile/app/layout.tsx`
- Create: `apps/frontend-mobile/app/(public)/home/page.tsx`
- Create: `apps/frontend-mobile/app/(public)/board/[id]/page.tsx`
- Create: `apps/frontend-mobile/app/(public)/post/[id]/page.tsx`
- Create: `apps/frontend-mobile/components/layout/mobile-shell.tsx`
- Create: `apps/frontend-mobile/tests/public-pages.spec.tsx`
- Test: `apps/frontend-mobile/tests/public-pages.spec.tsx`

- [ ] **Step 1: 모바일 공개 화면 계약 테스트를 먼저 작성한다**

```ts
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import HomePage from '../app/(public)/home/page';

vi.mock('@ddudle/shared-api/board', () => ({
  createBoardApi: () => ({
    getBoards: async () => ({
      items: [
        { slug: 'free', name: '자유 게시판', sortOrder: 1, readRule: 'PUBLIC', writeRule: 'VERIFIED_MEMBER', identityMode: 'NICKNAME' },
      ],
    }),
  }),
}));

describe('frontend-mobile public pages', () => {
  it('모바일 홈은 모바일 전용 네비와 게시판 링크를 렌더링한다', async () => {
    const html = renderToStaticMarkup(await HomePage());

    expect(html).toContain('떠들');
    expect(html).toContain('모바일');
    expect(html).toContain('자유 게시판');
    expect(html).not.toContain('sidebar-right');
  });
});
```

- [ ] **Step 2: 모바일 공개 화면 테스트가 먼저 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-mobile test -- public-pages.spec.tsx`
Expected: FAIL with unknown workspace package `@ddudle/frontend-mobile`

- [ ] **Step 3: 모바일 앱 패키지와 레이아웃 골격을 만든다**

```json
{
  "name": "@ddudle/frontend-mobile",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "test": "vitest run --exclude tests/e2e/**/*.spec.ts",
    "test:e2e": "playwright test --config=tests/e2e/playwright.config.ts",
    "typecheck": "tsc --noEmit && tsc --noEmit -p tests/e2e/tsconfig.json"
  }
}
```

```tsx
import type { Metadata } from 'next';
import '@ddudle/shared-theme/tokens.css';
import './globals.css';

export const metadata: Metadata = {
  title: '떠들 (ddudle) - 모바일',
  description: '떠들 모바일 웹 프런트엔드',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 4: 모바일 홈/게시판/상세 공개 화면을 최소 구현한다**

```tsx
import { createBoardApi } from '@ddudle/shared-api/board';
import { SITE_DOMAINS } from '@ddudle/shared-config/domains';
import { MobileShell } from '../../../components/layout/mobile-shell';

export default async function HomePage() {
  const boards = await createBoardApi(SITE_DOMAINS.api).getBoards();

  return (
    <MobileShell title="모바일 홈">
      <ul>
        {boards.items.map((board) => (
          <li key={board.slug}>
            <a href={`/board/${board.slug}`}>{board.name}</a>
          </li>
        ))}
      </ul>
    </MobileShell>
  );
}
```

```tsx
export function MobileShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main style={{ padding: '16px', maxWidth: '100%', margin: '0 auto' }}>
      <header style={{ marginBottom: '16px' }}>
        <strong>떠들 모바일</strong>
        <h1>{title}</h1>
      </header>
      {children}
    </main>
  );
}
```

- [ ] **Step 5: 모바일 공개 테스트를 돌리고 커밋한다**

Run: `pnpm --filter @ddudle/frontend-mobile test -- public-pages.spec.tsx`
Expected: PASS

```bash
git add apps/frontend-mobile
git commit -m "feat: bootstrap the dedicated frontend-mobile app"
```

### Task 5: 회원/관리자 기능 동등성과 모바일 성능 기준을 추가한다

**Files:**
- Create: `apps/frontend-mobile/app/login/page.tsx`
- Create: `apps/frontend-mobile/app/register/page.tsx`
- Create: `apps/frontend-mobile/app/search/page.tsx`
- Create: `apps/frontend-mobile/app/(member)/mypage/page.tsx`
- Create: `apps/frontend-mobile/app/(member)/write/[boardSlug]/page.tsx`
- Create: `apps/frontend-mobile/app/admin/page.tsx`
- Create: `apps/frontend-mobile/components/forms/mobile-login-form.tsx`
- Modify: `apps/frontend-mobile/app/layout.tsx`
- Modify: `apps/frontend-mobile/next.config.mjs`
- Create: `apps/frontend-mobile/tests/auth-guard.spec.tsx`
- Create: `apps/frontend-mobile/tests/admin-pages.spec.tsx`
- Test: `apps/frontend-mobile/tests/auth-guard.spec.tsx`
- Test: `apps/frontend-mobile/tests/admin-pages.spec.tsx`

- [ ] **Step 1: 모바일 회원/관리자 기능 계약 테스트를 먼저 추가한다**

```ts
import { describe, expect, it, vi } from 'vitest';
import MyPage from '../app/(member)/mypage/page';

vi.mock('../lib/auth', () => ({
  getSessionUser: vi.fn().mockResolvedValue({
    id: 'u-1',
    nickname: '테스터',
    status: 'active',
    permissions: ['admin:console'],
  }),
}));

describe('frontend-mobile member pages', () => {
  it('마이페이지가 활성 회원 정보를 렌더링한다', async () => {
    const html = String(await MyPage());
    expect(html).toContain('테스터');
  });
});
```

```ts
import { describe, expect, it } from 'vitest';

describe('frontend-mobile performance config', () => {
  it('모바일 앱은 이미지 포맷과 패키지 import 최적화를 켠다', async () => {
    const config = (await import('../next.config.mjs')).default;

    expect(config.images.formats).toContain('image/webp');
    expect(config.experimental.optimizePackageImports).toContain('react');
  });
});
```

- [ ] **Step 2: 모바일 회원/관리자 테스트가 먼저 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-mobile test -- auth-guard.spec.tsx admin-pages.spec.tsx`
Expected: FAIL with missing member/admin pages and missing mobile optimization config

- [ ] **Step 3: 모바일 회원/관리자 화면을 PC와 기능 동등 수준으로 추가한다**

```tsx
import { MobileLoginForm } from '../../components/forms/mobile-login-form';

export default function LoginPage() {
  return (
    <main>
      <h1>로그인</h1>
      <MobileLoginForm />
    </main>
  );
}
```

```tsx
export default function RegisterPage() {
  return (
    <main>
      <h1>회원가입</h1>
      <p>모바일 회원가입 폼</p>
    </main>
  );
}
```

```tsx
export default function SearchPage() {
  return (
    <main>
      <h1>검색</h1>
      <p>모바일 검색 결과 화면</p>
    </main>
  );
}
```

```tsx
import { getSessionUser } from '../../../lib/auth';

export default async function MyPage() {
  const user = await getSessionUser();

  if (!user) {
    return <main>로그인이 필요합니다.</main>;
  }

  return (
    <main>
      <h1>마이페이지</h1>
      <p>{user.nickname}</p>
      <p>{user.status}</p>
    </main>
  );
}
```

```tsx
import { getSessionUser } from '../../lib/auth';

export default async function AdminPage() {
  const user = await getSessionUser();

  if (!user?.permissions.includes('admin:console')) {
    return <main>접근 권한이 없습니다.</main>;
  }

  return <main>모바일 관리자 대시보드</main>;
}
```

- [ ] **Step 4: 모바일 성능 최적화 설정을 추가한다**

```js
const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    optimizePackageImports: ['react', 'react-dom'],
  },
};

export default nextConfig;
```

```tsx
import dynamic from 'next/dynamic';

const MobileEditor = dynamic(() => import('../../../components/editor/mobile-editor'), {
  ssr: false,
  loading: () => <p>편집기를 불러오는 중...</p>,
});
```

- [ ] **Step 5: 모바일 회원/관리자/성능 테스트를 돌리고 커밋한다**

Run: `pnpm --filter @ddudle/frontend-mobile test -- auth-guard.spec.tsx admin-pages.spec.tsx`
Expected: PASS

```bash
git add apps/frontend-mobile
git commit -m "feat: add member and admin parity to frontend-mobile"
```

### Task 6: 공유 세션과 강제 전환 쿠키를 두 앱에 연결

**Files:**
- Create: `apps/frontend-pc/middleware.ts`
- Create: `apps/frontend-mobile/middleware.ts`
- Create: `apps/frontend-pc/components/layout/switch-to-mobile-button.tsx`
- Create: `apps/frontend-mobile/components/layout/switch-to-pc-button.tsx`
- Modify: `apps/frontend-pc/lib/auth.ts`
- Modify: `apps/frontend-mobile/lib/auth.ts`
- Create: `apps/frontend-pc/tests/domain-routing.spec.ts`
- Create: `apps/frontend-mobile/tests/domain-routing.spec.ts`
- Test: `apps/frontend-pc/tests/domain-routing.spec.ts`
- Test: `apps/frontend-mobile/tests/domain-routing.spec.ts`

- [ ] **Step 1: 도메인 전환/쿠키 우선순위 테스트를 먼저 작성한다**

```ts
import { describe, expect, it } from 'vitest';
import { resolveTargetSite } from '../middleware';

describe('PC 앱 도메인 전환 규칙', () => {
  it('모바일 UA는 모바일 도메인으로 보낸다', () => {
    expect(resolveTargetSite({ host: 'www.example.com', userAgent: 'iphone', preference: '' })).toBe('mobile');
  });

  it('강제 데스크톱 설정은 UA보다 우선한다', () => {
    expect(resolveTargetSite({ host: 'm.example.com', userAgent: 'iphone', preference: 'desktop' })).toBe('desktop');
  });
});
```

- [ ] **Step 2: 라우팅 테스트가 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- domain-routing.spec.ts`
Expected: FAIL with missing `resolveTargetSite`

- [ ] **Step 3: 공통 도메인 판정 함수와 앱별 middleware를 구현한다**

```ts
export function resolveTargetSite(input: {
  host: string;
  userAgent: string;
  preference: string;
}) {
  if (input.preference === 'desktop') return 'desktop';
  if (input.preference === 'mobile') return 'mobile';

  const isMobile = /iphone|ipod|android.*mobile|windows phone/i.test(input.userAgent);
  return isMobile ? 'mobile' : 'desktop';
}
```

```ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { resolveTargetSite } from './lib/server/domain-routing';

export function middleware(request: NextRequest) {
  const preference = request.cookies.get('site_preference')?.value ?? '';
  const target = resolveTargetSite({
    host: request.nextUrl.host,
    userAgent: request.headers.get('user-agent') ?? '',
    preference,
  });

  if (target === 'mobile' && request.nextUrl.host === 'www.example.com') {
    return NextResponse.redirect(`https://m.example.com${request.nextUrl.pathname}${request.nextUrl.search}`, 307);
  }

  return NextResponse.next();
}
```

- [ ] **Step 4: 강제 전환 버튼을 양쪽 앱에 넣는다**

```tsx
'use client';

import { SITE_DOMAINS } from '@ddudle/shared-config/domains';

export function SwitchToMobileButton() {
  const handleClick = () => {
    document.cookie = 'site_preference=mobile; Domain=.example.com; Path=/; Max-Age=2592000; Secure; SameSite=Lax';
    window.location.href = `${SITE_DOMAINS.mobile}${window.location.pathname}${window.location.search}`;
  };

  return <button onClick={handleClick}>모바일 보기</button>;
}
```

```tsx
'use client';

import { SITE_DOMAINS } from '@ddudle/shared-config/domains';

export function SwitchToPcButton() {
  const handleClick = () => {
    document.cookie = 'site_preference=desktop; Domain=.example.com; Path=/; Max-Age=2592000; Secure; SameSite=Lax';
    window.location.href = `${SITE_DOMAINS.pc}${window.location.pathname}${window.location.search}`;
  };

  return <button onClick={handleClick}>PC 보기</button>;
}
```

- [ ] **Step 5: 도메인 라우팅 테스트를 돌리고 커밋한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- domain-routing.spec.ts && pnpm --filter @ddudle/frontend-mobile test -- domain-routing.spec.ts`
Expected: PASS

```bash
git add apps/frontend-pc apps/frontend-mobile
git commit -m "feat: add cross-domain routing and site preference controls"
```

### Task 7: 두 앱에 canonical/alternate SEO 메타데이터를 구현

**Files:**
- Create: `apps/frontend-pc/lib/seo/build-post-seo.ts`
- Create: `apps/frontend-mobile/lib/seo/build-post-seo.ts`
- Modify: `apps/frontend-pc/app/(public)/post/[id]/page.tsx`
- Modify: `apps/frontend-mobile/app/(public)/post/[id]/page.tsx`
- Create: `apps/frontend-pc/tests/seo.spec.ts`
- Create: `apps/frontend-mobile/tests/seo.spec.ts`
- Test: `apps/frontend-pc/tests/seo.spec.ts`
- Test: `apps/frontend-mobile/tests/seo.spec.ts`

- [ ] **Step 1: canonical/alternate 계약 테스트를 먼저 추가한다**

```ts
import { describe, expect, it } from 'vitest';
import { buildPcPostSeo } from '../lib/seo/build-post-seo';

describe('PC SEO 메타데이터', () => {
  it('PC 게시글은 자신을 canonical로 쓰고 모바일 alternate를 제공한다', () => {
    const seo = buildPcPostSeo('123', '테스트 글');

    expect(seo.alternates?.canonical).toBe('https://www.example.com/post/123');
    expect(seo.alternates?.media?.['only screen and (max-width: 768px)']).toBe('https://m.example.com/post/123');
  });
});
```

- [ ] **Step 2: SEO 테스트가 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- seo.spec.ts`
Expected: FAIL with missing `buildPcPostSeo`

- [ ] **Step 3: PC와 모바일의 SEO 유틸을 구현한다**

```ts
export function buildPcPostSeo(postId: string, title: string) {
  const pcUrl = `https://www.example.com/post/${postId}`;
  const mobileUrl = `https://m.example.com/post/${postId}`;

  return {
    title,
    alternates: {
      canonical: pcUrl,
      media: {
        'only screen and (max-width: 768px)': mobileUrl,
      },
    },
  };
}
```

```ts
export function buildMobilePostSeo(postId: string, title: string) {
  const pcUrl = `https://www.example.com/post/${postId}`;

  return {
    title,
    alternates: {
      canonical: pcUrl,
    },
  };
}
```

- [ ] **Step 4: 게시글 페이지가 새 SEO 유틸을 사용하도록 바꾼다**

```tsx
import { buildPcPostSeo } from '../../../../lib/seo/build-post-seo';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return buildPcPostSeo(id, '게시글');
}
```

- [ ] **Step 5: SEO 테스트를 다시 돌리고 커밋한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- seo.spec.ts && pnpm --filter @ddudle/frontend-mobile test -- seo.spec.ts`
Expected: PASS

```bash
git add apps/frontend-pc apps/frontend-mobile
git commit -m "feat: add canonical and alternate metadata to both apps"
```

### Task 8: 광고 정책 공유와 앱별 광고/트래킹 분리를 구현

**Files:**
- Create: `packages/shared-config/src/ads.ts`
- Create: `packages/shared-tracking/package.json`
- Create: `packages/shared-tracking/src/events.ts`
- Create: `packages/shared-tracking/src/ga.ts`
- Modify: `apps/frontend-pc/components/ad-banner.tsx`
- Create: `apps/frontend-mobile/components/ads/mobile-ad-slot.tsx`
- Modify: `apps/frontend-pc/app/layout.tsx`
- Modify: `apps/frontend-mobile/app/layout.tsx`
- Create: `apps/frontend-pc/tests/tracking.spec.ts`
- Create: `apps/frontend-mobile/tests/tracking.spec.ts`
- Test: `apps/frontend-pc/tests/tracking.spec.ts`

- [ ] **Step 1: 광고/트래킹 공통 이벤트 계약을 테스트로 추가한다**

```ts
import { describe, expect, it } from 'vitest';
import { buildPageViewEvent } from '@ddudle/shared-tracking/events';

describe('공통 페이지뷰 이벤트', () => {
  it('플랫폼과 도메인 차원을 항상 포함한다', () => {
    expect(
      buildPageViewEvent({
        appPlatform: 'mobile',
        siteDomain: 'm',
        path: '/post/123',
      }),
    ).toMatchObject({
      name: 'page_view',
      params: {
        app_platform: 'mobile',
        site_domain: 'm',
        path: '/post/123',
      },
    });
  });
});
```

- [ ] **Step 2: 트래킹 테스트가 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- tracking.spec.ts`
Expected: FAIL with missing `@ddudle/shared-tracking`

- [ ] **Step 3: 광고 정책과 공통 이벤트 빌더를 만든다**

```ts
export const AD_SLOTS = {
  pc: {
    homeTop: 'pc-home-top',
    sidebarPrimary: 'pc-sidebar-primary',
    postInline: 'pc-post-inline',
  },
  mobile: {
    listInline: 'mobile-list-inline',
    postTop: 'mobile-post-top',
    postBottom: 'mobile-post-bottom',
  },
} as const;
```

```ts
export function buildPageViewEvent(input: {
  appPlatform: 'pc' | 'mobile';
  siteDomain: 'www' | 'm';
  path: string;
}) {
  return {
    name: 'page_view',
    params: {
      app_platform: input.appPlatform,
      site_domain: input.siteDomain,
      path: input.path,
    },
  };
}
```

- [ ] **Step 4: PC와 모바일이 각자 다른 광고 컴포넌트를 쓰게 만든다**

```tsx
import { AD_SLOTS } from '@ddudle/shared-config/ads';

export function MobileAdSlot({ slot }: { slot: keyof typeof AD_SLOTS.mobile }) {
  return (
    <div data-slot={AD_SLOTS.mobile[slot]} style={{ minHeight: '100px', borderRadius: '12px', background: 'var(--bg-sub)' }}>
      모바일 광고 슬롯
    </div>
  );
}
```

```tsx
import Script from 'next/script';

export function TrackingScripts() {
  return (
    <>
      <Script id="ga-loader" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);}`}
      </Script>
    </>
  );
}
```

- [ ] **Step 5: 트래킹/광고 계약 테스트를 돌리고 커밋한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- tracking.spec.ts && pnpm --filter @ddudle/frontend-mobile test -- tracking.spec.ts`
Expected: PASS

```bash
git add packages/shared-config packages/shared-tracking apps/frontend-pc apps/frontend-mobile
git commit -m "feat: split ad rendering while sharing ad policy and tracking schema"
```

### Task 9: Nginx와 E2E로 www/m 전환, 세션 공유, 공개 페이지 회귀를 끝낸다

**Files:**
- Modify: `docker/nginx/default.conf`
- Modify: `docker-compose.yml`
- Create: `apps/frontend-pc/tests/e2e/domain-switch.spec.ts`
- Create: `apps/frontend-mobile/tests/e2e/domain-switch.spec.ts`
- Modify: `apps/frontend-pc/tests/e2e/playwright.config.ts`
- Modify: `apps/frontend-mobile/tests/e2e/playwright.config.ts`
- Test: `apps/frontend-pc/tests/e2e/domain-switch.spec.ts`
- Test: `apps/frontend-mobile/tests/e2e/domain-switch.spec.ts`

- [ ] **Step 1: 도메인 전환과 세션 공유 E2E를 먼저 작성한다**

```ts
import { test, expect } from '@playwright/test';

test('모바일 UA는 www 요청 시 m 도메인으로 이동한다', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium');

  await page.context().setExtraHTTPHeaders({
    'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
  });

  await page.goto('http://www.example.com/home');
  await expect(page).toHaveURL(/m\.example\.com\/home/);
});

test('강제 PC 보기 쿠키가 있으면 모바일 UA여도 www를 유지한다', async ({ page, context }) => {
  await context.addCookies([
    {
      name: 'site_preference',
      value: 'desktop',
      domain: '.example.com',
      path: '/',
    },
  ]);

  await page.goto('http://m.example.com/home');
  await expect(page).toHaveURL(/www\.example\.com\/home/);
});
```

- [ ] **Step 2: E2E가 먼저 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test:e2e -- domain-switch.spec.ts`
Expected: FAIL with unresolved host routing and missing dual-app compose setup

- [ ] **Step 3: Nginx를 UA + preference 기준 이중 도메인 프록시로 바꾼다**

```nginx
map $http_user_agent $is_mobile_ua {
  default 0;
  ~*(iphone|ipod|android.*mobile|windows phone) 1;
}

map $cookie_site_preference $forced_site {
  default "";
  desktop "desktop";
  mobile "mobile";
}

server {
  listen 80;
  server_name www.example.com;

  if ($forced_site = mobile) {
    return 302 http://m.example.com$request_uri;
  }

  if ($forced_site = "") {
    if ($is_mobile_ua = 1) {
      return 302 http://m.example.com$request_uri;
    }
  }

  location / {
    proxy_pass http://frontend_pc;
  }
}

server {
  listen 80;
  server_name m.example.com;

  if ($forced_site = desktop) {
    return 302 http://www.example.com$request_uri;
  }

  if ($forced_site = "") {
    if ($is_mobile_ua = 0) {
      return 302 http://www.example.com$request_uri;
    }
  }

  location / {
    proxy_pass http://frontend_mobile;
  }
}
```

- [ ] **Step 4: 전체 회귀 검증 명령을 준비한다**

```bash
pnpm --filter @ddudle/frontend-pc test
pnpm --filter @ddudle/frontend-mobile test
pnpm --filter @ddudle/frontend-pc test:e2e
pnpm --filter @ddudle/frontend-mobile test:e2e
docker compose config
```

- [ ] **Step 5: 전체 검증을 돌리고 커밋한다**

Run: `pnpm test && pnpm --filter @ddudle/frontend-pc test:e2e && pnpm --filter @ddudle/frontend-mobile test:e2e && docker compose config`
Expected: PASS

```bash
git add docker/nginx/default.conf docker-compose.yml apps/frontend-pc/tests/e2e apps/frontend-mobile/tests/e2e
git commit -m "feat: finish split-domain routing and end-to-end verification"
```
