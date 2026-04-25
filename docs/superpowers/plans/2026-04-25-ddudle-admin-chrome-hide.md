# DDudle 관리자 콘솔 chrome 숨김 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자 운영 콘솔(`admin` 경로)에서 상단 광고 배너와 우측 사이드바를 숨기고, 관리자 본문 캔버스를 더 넓은 단일 컬럼으로 확장한다.

**Architecture:** `apps/frontend-pc/app/admin/layout.tsx` 안에 관리자 전용 chrome 정책 스타일 블록을 주입해 `#global-top-leaderboard-shell`, `.sidebar-right`, `.app-container`를 `admin` 경로에서만 재정의한다. 공개 서비스 루트 레이아웃은 유지하고, 관리자 경로에만 얇은 스타일 정책을 적용하는 구조로 간다.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Vitest SSR tests, 기존 `AdminLayout` / `AdminShell`

---

### Task 1: 관리자 chrome 숨김 계약을 테스트로 먼저 고정

**Files:**
- Modify: `apps/frontend-pc/tests/admin-nav.spec.tsx`
- Test: `apps/frontend-pc/tests/admin-nav.spec.tsx`

- [ ] **Step 1: 관리자 레이아웃에 광고/사이드바 숨김 규칙 기대값을 추가한다**

```tsx
it('관리자 레이아웃이 공개 chrome 숨김 규칙을 주입한다', async () => {
  getSessionUserMock.mockResolvedValueOnce(createSessionUser({
    permissions: ['board.manage'],
  }));

  const html = renderToStaticMarkup(
    await AdminLayout({
      children: createElement('div', undefined, 'admin body'),
    }),
  );

  expect(html).toContain('#global-top-leaderboard-shell');
  expect(html).toContain('display: none');
  expect(html).toContain('.sidebar-right');
  expect(html).toContain('.app-container');
  expect(html).toContain('grid-template-columns: 1fr');
});
```

- [ ] **Step 2: 새 기대값이 실제로 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-nav.spec.tsx`
Expected: FAIL because `AdminLayout` does not inject any admin chrome policy yet

- [ ] **Step 3: 실패 상태를 유지한 채 테스트 파일만 커밋한다**

```bash
git add apps/frontend-pc/tests/admin-nav.spec.tsx
git commit -m "test: lock admin chrome hiding expectations"
```

### Task 2: `admin/layout.tsx`에서 관리자 chrome 정책을 적용한다

**Files:**
- Modify: `apps/frontend-pc/app/admin/layout.tsx`
- Test: `apps/frontend-pc/tests/admin-nav.spec.tsx`

- [ ] **Step 1: 관리자 전용 스타일 블록을 `admin/layout.tsx`에 추가한다**

```tsx
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { AdminShell } from '../../components/admin/admin-shell';
import { hasAdminConsoleAccess } from '../../components/admin/admin-nav';
import { getSessionUser } from '../../lib/auth';

const adminChromePolicy = `
  #global-top-leaderboard-shell {
    display: none !important;
  }

  .sidebar-right {
    display: none !important;
  }

  .app-container {
    max-width: 1648px !important;
    grid-template-columns: 1fr !important;
  }
`;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminConsoleAccess(user.permissions)) {
    notFound();
  }

  return (
    <>
      <style>{adminChromePolicy}</style>
      <AdminShell permissions={user.permissions}>{children}</AdminShell>
    </>
  );
}
```

- [ ] **Step 2: 관리자 chrome 테스트를 다시 돌려 녹색으로 만든다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-nav.spec.tsx`
Expected: PASS

- [ ] **Step 3: 관리자 chrome 정책을 커밋한다**

```bash
git add apps/frontend-pc/app/admin/layout.tsx apps/frontend-pc/tests/admin-nav.spec.tsx
git commit -m "feat: hide public chrome on admin routes"
```

### Task 3: 관리자 캔버스 폭이 실제로 넓어졌는지와 공개 페이지 비영향을 확인한다

**Files:**
- Modify: `apps/frontend-pc/tests/public-pages.spec.tsx`
- Test: `apps/frontend-pc/tests/public-pages.spec.tsx`
- Test: `apps/frontend-pc/tests/admin-nav.spec.tsx`

- [ ] **Step 1: 공개 페이지 비영향 테스트를 추가한다**

```tsx
it('공개 홈에서는 관리자 chrome 숨김 규칙이 포함되지 않는다', async () => {
  fetchMock.mockResolvedValue(
    jsonResponse({
      items: [],
    }),
  );

  const html = renderToStaticMarkup(
    await RootLayout({ children: await HomePageContent() }),
  );

  expect(html).not.toContain('#global-top-leaderboard-shell {');
  expect(html).not.toContain('.sidebar-right { display: none');
});
```

- [ ] **Step 2: 공개 페이지 비영향 테스트가 실제로 PASS인지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- public-pages.spec.tsx admin-nav.spec.tsx`
Expected: PASS

- [ ] **Step 3: 전체 관련 회귀를 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc typecheck`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc build`
Expected: PASS

- [ ] **Step 4: 최종 커밋을 남긴다**

```bash
git add apps/frontend-pc/tests/public-pages.spec.tsx
git commit -m "test: verify admin chrome hiding stays scoped to admin routes"
```
