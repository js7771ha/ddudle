# DDudle 관리자 운영 콘솔 스타일 개선 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자 운영 콘솔의 모든 페이지를 공개 서비스 톤을 유지한 공통 프레임 위로 정리하고, 기능 변경 없이 스타일과 작은 UX 개선만 반영한다.

**Architecture:** `AdminShell`을 운영 콘솔 전역 프레임으로 강화하고, `AdminPageHeader`, `AdminSection`, `AdminStatCard`, `AdminBadge` 같은 얇은 공통 UI 단위를 추가한다. 각 관리자 페이지는 기존 데이터 로직과 테이블/폼 컴포넌트를 유지한 채, 새 공통 프레임과 패널/배지 패턴을 사용하도록 순차적으로 이동한다.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Vitest SSR tests, 기존 관리자 컴포넌트(`AdminShell`, `AdminNav`, `BoardPolicyForm`, `MemberTable`, `ReportTable`)

---

### Task 1: 관리자 공통 프레임과 UI 단위 계약을 테스트로 먼저 고정

**Files:**
- Modify: `apps/frontend-pc/tests/admin-nav.spec.tsx`
- Modify: `apps/frontend-pc/tests/admin-pages.spec.tsx`
- Create: `apps/frontend-pc/components/admin/admin-page-header.tsx`
- Create: `apps/frontend-pc/components/admin/admin-section.tsx`
- Create: `apps/frontend-pc/components/admin/admin-stat-card.tsx`
- Create: `apps/frontend-pc/components/admin/admin-badge.tsx`
- Test: `apps/frontend-pc/tests/admin-nav.spec.tsx`
- Test: `apps/frontend-pc/tests/admin-pages.spec.tsx`

- [ ] **Step 1: 관리자 공통 프레임의 기대 HTML 마커를 먼저 테스트에 추가한다**

```tsx
it('운영 콘솔 레이아웃이 공통 헤더와 관리자 캔버스를 렌더링한다', async () => {
  getSessionUserMock.mockResolvedValueOnce(
    createSessionUser({
      permissions: ['board.manage'],
    }),
  );

  const html = renderToStaticMarkup(
    await AdminLayout({
      children: createElement('div', undefined, 'admin content'),
    }),
  );

  expect(html).toContain('운영 콘솔');
  expect(html).toContain('운영 권한이 있는 모듈만 노출됩니다.');
  expect(html).toContain('data-admin-shell="true"');
  expect(html).toContain('data-admin-sidebar="true"');
  expect(html).toContain('data-admin-content="true"');
});

it('신고 검토 페이지가 공통 페이지 헤더와 섹션 패널을 사용한다', async () => {
  getSessionUserMock.mockResolvedValueOnce({
    id: 'admin-1',
    nickname: 'operator',
    status: 'active',
    permissions: ['moderation.manage'],
  });
  cookiesMock.mockResolvedValue({
    getAll: () => [{ name: 'ddudle_session', value: 'opaque-session' }],
  });
  fetchMock.mockResolvedValueOnce(
    jsonResponse({
      items: [],
    }),
  );

  const html = renderToStaticMarkup(await AdminReportsPage());

  expect(html).toContain('data-admin-page-header="true"');
  expect(html).toContain('data-admin-section="true"');
  expect(html).toContain('열린 신고가 없습니다.');
});
```

- [ ] **Step 2: 새 SSR 마커 테스트가 실제로 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-nav.spec.tsx admin-pages.spec.tsx`
Expected: FAIL because `data-admin-shell`, `data-admin-page-header`, and `data-admin-section` markers do not exist yet

- [ ] **Step 3: 공통 관리자 UI 단위의 최소 컴포넌트 파일을 만든다**

```tsx
import type { ReactNode } from 'react';

type AdminPageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
};

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: AdminPageHeaderProps) {
  return (
    <header
      data-admin-page-header="true"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: '24px',
      }}
    >
      <div style={{ display: 'grid', gap: '8px' }}>
        <p style={{ margin: 0, fontSize: '12px', fontWeight: 800, color: 'var(--primary)' }}>
          {eyebrow}
        </p>
        <h1 style={{ margin: 0, fontSize: '32px', letterSpacing: '-0.03em' }}>{title}</h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{description}</p>
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}
```

```tsx
import type { ReactNode } from 'react';

type AdminSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

export function AdminSection({ title, description, children }: AdminSectionProps) {
  return (
    <section
      data-admin-section="true"
      style={{
        background: '#ffffff',
        border: '1px solid rgba(15, 23, 42, 0.08)',
        borderRadius: '20px',
        padding: '24px',
        boxShadow: '0 18px 40px rgba(15, 23, 42, 0.06)',
      }}
    >
      <div style={{ display: 'grid', gap: '6px', marginBottom: '18px' }}>
        <h2 style={{ margin: 0, fontSize: '20px' }}>{title}</h2>
        {description ? (
          <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
```

```tsx
type AdminStatCardProps = {
  label: string;
  value: string;
  tone?: 'default' | 'success' | 'warning';
};

const toneStyles = {
  default: { background: '#ffffff', borderColor: 'rgba(15, 23, 42, 0.08)' },
  success: { background: '#ecfdf5', borderColor: '#86efac' },
  warning: { background: '#fffbeb', borderColor: '#fcd34d' },
} as const;

export function AdminStatCard({ label, value, tone = 'default' }: AdminStatCardProps) {
  return (
    <div
      style={{
        padding: '20px',
        borderRadius: '18px',
        border: `1px solid ${toneStyles[tone].borderColor}`,
        background: toneStyles[tone].background,
      }}
    >
      <p style={{ margin: 0, fontSize: '12px', color: '#475467', fontWeight: 700 }}>{label}</p>
      <strong style={{ display: 'block', marginTop: '8px', fontSize: '28px' }}>{value}</strong>
    </div>
  );
}
```

```tsx
type AdminBadgeTone = 'default' | 'success' | 'warning' | 'danger';

const badgeToneStyle = {
  default: { background: '#eef2ff', color: '#3730a3' },
  success: { background: '#ecfdf5', color: '#047857' },
  warning: { background: '#fffbeb', color: '#b45309' },
  danger: { background: '#fef2f2', color: '#b91c1c' },
} as const;

export function AdminBadge({ label, tone = 'default' }: { label: string; tone?: AdminBadgeTone }) {
  return (
    <span
      data-admin-badge="true"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 10px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: 800,
        ...badgeToneStyle[tone],
      }}
    >
      {label}
    </span>
  );
}
```

- [ ] **Step 4: 테스트를 다시 돌려 공통 마커 계약이 살아나는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-nav.spec.tsx admin-pages.spec.tsx`
Expected: the new SSR marker assertions still FAIL because `AdminShell` and the admin pages are not wired to the new components yet

- [ ] **Step 5: 공통 UI 단위만 스테이징하고 커밋한다**

```bash
git add \
  apps/frontend-pc/components/admin/admin-page-header.tsx \
  apps/frontend-pc/components/admin/admin-section.tsx \
  apps/frontend-pc/components/admin/admin-stat-card.tsx \
  apps/frontend-pc/components/admin/admin-badge.tsx \
  apps/frontend-pc/tests/admin-nav.spec.tsx \
  apps/frontend-pc/tests/admin-pages.spec.tsx
git commit -m "feat: add shared admin console UI primitives"
```

### Task 2: `AdminShell`을 운영 콘솔 공통 프레임으로 강화한다

**Files:**
- Modify: `apps/frontend-pc/components/admin/admin-shell.tsx`
- Modify: `apps/frontend-pc/components/admin/admin-nav.tsx`
- Test: `apps/frontend-pc/tests/admin-nav.spec.tsx`

- [ ] **Step 1: `AdminShell`의 목표 구조를 테스트에 먼저 반영한다**

```tsx
it('운영 메뉴가 카드형 사이드바와 활성 상태를 함께 렌더링한다', () => {
  const html = renderToStaticMarkup(
    createElement(AdminNav, {
      permissions: ['board.manage', 'member.manage'],
      currentPath: '/admin/boards',
    }),
  );

  expect(html).toContain('data-admin-nav="true"');
  expect(html).toContain('data-admin-nav-item-active="true"');
  expect(html).toContain('게시판 관리');
  expect(html).toContain('회원 관리');
});
```

- [ ] **Step 2: 새 사이드바/활성 상태 테스트가 실제로 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-nav.spec.tsx`
Expected: FAIL because `AdminNav` does not accept `currentPath` and does not emit active-state markers yet

- [ ] **Step 3: `AdminShell`을 2열 운영 워크스페이스로 바꾼다**

```tsx
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AdminNav } from './admin-nav';

type AdminShellProps = {
  permissions: string[];
  currentPath?: string;
  children: ReactNode;
};

export function AdminShell({ permissions, currentPath = '/admin', children }: AdminShellProps) {
  return (
    <main
      data-admin-shell="true"
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #f8fbff 0%, #eef3f8 100%)',
        padding: '32px 24px 48px',
      }}
    >
      <div
        style={{
          maxWidth: '1648px',
          margin: '0 auto',
          display: 'grid',
          gap: '24px',
        }}
      >
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#ffffff',
            borderRadius: '24px',
            padding: '20px 24px',
            boxShadow: '0 18px 40px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div style={{ display: 'grid', gap: '6px' }}>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--primary)', fontWeight: 800 }}>운영</p>
            <h1 style={{ margin: 0, fontSize: '28px' }}>운영 콘솔</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>운영 권한이 있는 모듈만 노출됩니다.</p>
          </div>
          <Link href="/" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            공개 서비스로 돌아가기
          </Link>
        </header>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '280px minmax(0, 1fr)',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          <aside data-admin-sidebar="true">
            <AdminNav permissions={permissions} currentPath={currentPath} />
          </aside>
          <section data-admin-content="true" style={{ display: 'grid', gap: '24px' }}>
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 4: `AdminNav`를 카드형 메뉴와 활성 상태로 바꾼다**

```tsx
import Link from 'next/link';
import type { AdminPermission } from './admin-types';

export function AdminNav({
  permissions,
  currentPath = '',
}: {
  permissions: string[];
  currentPath?: string;
}) {
  const items = getVisibleAdminNavItems(permissions);

  return (
    <nav
      aria-label="운영 메뉴"
      data-admin-nav="true"
      style={{
        background: '#ffffff',
        borderRadius: '20px',
        padding: '18px',
        boxShadow: '0 18px 40px rgba(15, 23, 42, 0.06)',
      }}
    >
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '10px' }}>
        {items.map((item) => {
          const isActive = currentPath === item.href;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                data-admin-nav-item-active={isActive ? 'true' : 'false'}
                style={{
                  display: 'block',
                  padding: '12px 14px',
                  borderRadius: '14px',
                  background: isActive ? '#eef2ff' : 'transparent',
                  color: isActive ? '#3730a3' : '#101828',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
```

- [ ] **Step 5: `AdminShell`/`AdminNav` 테스트를 다시 돌려 공통 프레임이 살아났는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-nav.spec.tsx`
Expected: PASS

```bash
git add \
  apps/frontend-pc/components/admin/admin-shell.tsx \
  apps/frontend-pc/components/admin/admin-nav.tsx \
  apps/frontend-pc/tests/admin-nav.spec.tsx
git commit -m "feat: restyle the shared admin console shell"
```

### Task 3: 운영 콘솔 홈을 카드형 대시보드로 개선한다

**Files:**
- Modify: `apps/frontend-pc/app/admin/page.tsx`
- Modify: `apps/frontend-pc/app/admin/layout.tsx`
- Test: `apps/frontend-pc/tests/admin-pages.spec.tsx`

- [ ] **Step 1: 홈 대시보드의 기대 SSR 구조를 테스트로 추가한다**

```tsx
it('운영 콘솔 홈이 요약 카드와 빠른 진입 패널을 렌더링한다', async () => {
  getSessionUserMock.mockResolvedValueOnce({
    id: 'admin-1',
    nickname: 'operator',
    status: 'active',
    permissions: ['board.manage', 'moderation.manage'],
  });

  const html = renderToStaticMarkup(await AdminHomePage());

  expect(html).toContain('data-admin-page-header="true"');
  expect(html).toContain('권한 있는 모듈 수');
  expect(html).toContain('시스템 상태');
  expect(html).toContain('게시판 관리');
  expect(html).toContain('신고 검토');
});
```

- [ ] **Step 2: 홈 대시보드 테스트가 실제로 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: FAIL because the admin home page is still plain text/links

- [ ] **Step 3: `AdminLayout`이 현재 경로를 `AdminShell`에 전달하도록 바꾼다**

```tsx
import type { ReactNode } from 'react';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { AdminShell } from '../../components/admin/admin-shell';
import { hasAdminConsoleAccess } from '../../components/admin/admin-nav';
import { getSessionUser } from '../../lib/auth';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminConsoleAccess(user.permissions)) {
    notFound();
  }

  const currentPath = (await headers()).get('x-pathname') ?? '/admin';

  return (
    <AdminShell permissions={user.permissions} currentPath={currentPath}>
      {children}
    </AdminShell>
  );
}
```

- [ ] **Step 4: 관리자 홈을 카드형 대시보드로 바꾼다**

```tsx
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdminPageHeader } from '../../components/admin/admin-page-header';
import { AdminSection } from '../../components/admin/admin-section';
import { AdminStatCard } from '../../components/admin/admin-stat-card';
import { getVisibleAdminNavItems, hasAdminConsoleAccess } from '../../components/admin/admin-nav';
import { getSessionUser } from '../../lib/auth';

export default async function AdminHomePage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminConsoleAccess(user.permissions)) {
    notFound();
  }

  const navItems = getVisibleAdminNavItems(user.permissions);

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="운영 콘솔"
        description="권한이 있는 모듈만 표시되며, 운영 현황과 빠른 진입점을 한 번에 확인할 수 있습니다."
      />

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' }}>
        <AdminStatCard label="권한 있는 모듈 수" value={`${navItems.length}`} />
        <AdminStatCard label="시스템 상태" value="정상" tone="success" />
        <AdminStatCard label="대기 중인 신고" value="0건" tone="warning" />
      </section>

      <AdminSection title="빠른 진입" description="지금 접근 가능한 운영 모듈입니다.">
        <div style={{ display: 'grid', gap: '12px' }}>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 18px',
                borderRadius: '16px',
                background: '#f8fafc',
                color: '#0f172a',
                textDecoration: 'none',
                fontWeight: 700,
              }}
            >
              <span>{item.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </AdminSection>
    </main>
  );
}
```

- [ ] **Step 5: 관리자 홈 테스트를 다시 돌려 대시보드 구조가 살아났는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: PASS

```bash
git add \
  apps/frontend-pc/app/admin/layout.tsx \
  apps/frontend-pc/app/admin/page.tsx \
  apps/frontend-pc/tests/admin-pages.spec.tsx
git commit -m "feat: redesign the admin home dashboard"
```

### Task 4: 게시판 관리와 광고 정책 페이지를 공통 섹션 패턴으로 맞춘다

**Files:**
- Modify: `apps/frontend-pc/app/admin/boards/page.tsx`
- Modify: `apps/frontend-pc/app/admin/ads/page.tsx`
- Modify: `apps/frontend-pc/components/admin/board-policy-form.tsx`
- Test: `apps/frontend-pc/tests/admin-pages.spec.tsx`

- [ ] **Step 1: 게시판/광고 페이지의 공통 섹션 구조를 먼저 테스트에 추가한다**

```tsx
it('게시판 관리 페이지가 공통 헤더와 정책 섹션 패널을 렌더링한다', async () => {
  getSessionUserMock.mockResolvedValueOnce({
    id: 'admin-1',
    nickname: 'operator',
    status: 'active',
    permissions: ['board.manage'],
  });
  fetchAdminJsonMock.mockResolvedValueOnce({
    items: [],
  } as never);

  const html = renderToStaticMarkup(await AdminBoardsPage());

  expect(html).toContain('data-admin-page-header="true"');
  expect(html).toContain('data-admin-section="true"');
  expect(html).toContain('게시판 정책과 광고 노출 여부를 운영 권한으로 조정합니다.');
});
```

- [ ] **Step 2: 공통 섹션 테스트가 실제로 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: FAIL because boards/ads pages still render plain headings and links

- [ ] **Step 3: 게시판 관리 페이지를 헤더 + 섹션 패턴으로 감싼다**

```tsx
import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../components/admin/admin-api';
import { BoardPolicyForm } from '../../../components/admin/board-policy-form';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import { AdminPageHeader } from '../../../components/admin/admin-page-header';
import { AdminSection } from '../../../components/admin/admin-section';
import type { AdminBoardsResponse } from '../../../components/admin/admin-types';
import { getSessionUser } from '../../../lib/auth';

export default async function AdminBoardsPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'board.manage')) {
    notFound();
  }

  const response = await fetchAdminJson<AdminBoardsResponse>('/admin/boards');

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="게시판 관리"
        description="게시판 정책과 광고 노출 여부를 운영 권한으로 조정합니다."
      />
      <AdminSection
        title="게시판 정책 편집"
        description="작성자 표기, 읽기/쓰기 규칙, 광고 노출 옵션을 게시판 단위로 조정합니다."
      >
        <BoardPolicyForm boards={response.items} />
      </AdminSection>
    </main>
  );
}
```

- [ ] **Step 4: 광고 정책 페이지를 CTA 패널로 정리하고 `BoardPolicyForm`의 테이블 위계를 보강한다**

```tsx
export default async function AdminAdsPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'ads.manage')) {
    notFound();
  }

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="광고 정책"
        description="보드별 광고 노출 기준은 게시판 관리에서 함께 조정합니다."
      />
      <AdminSection
        title="광고 정책 이동"
        description="광고 설정은 게시판 정책과 같이 움직이므로, 게시판 관리 화면으로 이동해 수정합니다."
      >
        <Link
          href="/admin/boards"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 16px',
            borderRadius: '14px',
            background: 'var(--primary)',
            color: '#ffffff',
            textDecoration: 'none',
            fontWeight: 700,
          }}
        >
          게시판 관리로 이동
        </Link>
      </AdminSection>
    </main>
  );
}
```

```tsx
<table
  style={{
    width: '100%',
    borderCollapse: 'separate',
    borderSpacing: 0,
    border: '1px solid rgba(15, 23, 42, 0.08)',
    borderRadius: '18px',
    overflow: 'hidden',
    background: '#ffffff',
  }}
>
```

- [ ] **Step 5: 게시판/광고 정책 페이지 테스트를 다시 돌려 공통 패턴이 적용됐는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: PASS

```bash
git add \
  apps/frontend-pc/app/admin/boards/page.tsx \
  apps/frontend-pc/app/admin/ads/page.tsx \
  apps/frontend-pc/components/admin/board-policy-form.tsx \
  apps/frontend-pc/tests/admin-pages.spec.tsx
git commit -m "feat: align board and ads admin pages to the shared shell"
```

### Task 5: 회원 관리와 신고 검토를 고밀도 실무 페이지로 정리한다

**Files:**
- Modify: `apps/frontend-pc/app/admin/members/page.tsx`
- Modify: `apps/frontend-pc/app/admin/reports/page.tsx`
- Modify: `apps/frontend-pc/components/admin/member-table.tsx`
- Modify: `apps/frontend-pc/components/admin/report-table.tsx`
- Test: `apps/frontend-pc/tests/admin-pages.spec.tsx`

- [ ] **Step 1: 회원/신고 페이지의 배지/섹션 기대 구조를 먼저 테스트에 추가한다**

```tsx
it('회원 관리 페이지가 상태 배지를 포함한 공통 섹션을 렌더링한다', async () => {
  getSessionUserMock.mockResolvedValueOnce({
    id: 'admin-1',
    nickname: 'operator',
    status: 'active',
    permissions: ['member.manage'],
  });
  fetchAdminJsonMock.mockResolvedValueOnce({
    items: [
      {
        id: 'user-1',
        nickname: 'member',
        email: 'member@example.com',
        status: 'ACTIVE',
        permissions: ['board.manage'],
      },
    ],
  } as never);

  const html = renderToStaticMarkup(await AdminMembersPage());

  expect(html).toContain('data-admin-page-header="true"');
  expect(html).toContain('data-admin-section="true"');
  expect(html).toContain('data-admin-badge="true"');
});
```

- [ ] **Step 2: 새 배지/섹션 테스트가 실제로 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: FAIL because `MemberTable` / `ReportTable` do not render styled badges or section wrappers yet

- [ ] **Step 3: 회원 관리 페이지와 `MemberTable`을 배지/고밀도 패널 패턴으로 바꾼다**

```tsx
export default async function AdminMembersPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'member.manage')) {
    notFound();
  }

  const response = await fetchAdminJson<AdminMembersResponse>('/admin/members');

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="회원 관리"
        description="회원 상태와 현재 부여된 운영 권한 코드를 함께 확인합니다."
      />
      <AdminSection
        title="회원 상태 조정"
        description="회원 상태는 즉시 저장되며, 운영 권한 코드는 읽기 전용으로 함께 노출됩니다."
      >
        <MemberTable members={response.items} />
      </AdminSection>
    </main>
  );
}
```

```tsx
<td>
  <AdminBadge
    label={member.status === 'ACTIVE' ? '활동 중' : member.status === 'SUSPENDED' ? '정지' : '인증 대기'}
    tone={member.status === 'ACTIVE' ? 'success' : member.status === 'SUSPENDED' ? 'danger' : 'warning'}
  />
</td>
```

- [ ] **Step 4: 신고 검토 페이지와 `ReportTable`을 상태 강조 패널로 바꾼다**

```tsx
export default async function AdminReportsPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'moderation.manage')) {
    notFound();
  }

  const response = await fetchAdminJson<AdminReportsResponse>('/admin/reports');

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="신고 검토"
        description="열린 신고를 최근 접수 순으로 확인합니다."
      />
      <AdminSection
        title="접수된 신고"
        description="위험도와 상태를 배지로 구분해 빠르게 스캔할 수 있게 정리합니다."
      >
        <ReportTable rows={response.items} emptyMessage="열린 신고가 없습니다." />
      </AdminSection>
    </main>
  );
}
```

```tsx
if (rows.length === 0) {
  return (
    <div
      style={{
        padding: '24px',
        borderRadius: '16px',
        background: '#f8fafc',
        color: '#475467',
      }}
    >
      {emptyMessage}
    </div>
  );
}
```

- [ ] **Step 5: 회원/신고 페이지 테스트를 다시 돌려 고밀도 실무 패턴이 적용됐는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: PASS

```bash
git add \
  apps/frontend-pc/app/admin/members/page.tsx \
  apps/frontend-pc/app/admin/reports/page.tsx \
  apps/frontend-pc/components/admin/member-table.tsx \
  apps/frontend-pc/components/admin/report-table.tsx \
  apps/frontend-pc/tests/admin-pages.spec.tsx
git commit -m "feat: restyle member and report admin views for operations"
```

### Task 6: 관리자 전체 회귀를 마무리하고 스타일 변경을 검증한다

**Files:**
- Modify: `apps/frontend-pc/tests/admin-pages.spec.tsx`
- Modify: `apps/frontend-pc/tests/admin-nav.spec.tsx`
- Test: `apps/frontend-pc/tests/admin-pages.spec.tsx`
- Test: `apps/frontend-pc/tests/admin-nav.spec.tsx`
- Test: `apps/frontend-pc/tests/public-pages.spec.tsx`

- [ ] **Step 1: 최종 SSR 회귀 기대값을 한 번 더 보강한다**

```tsx
it('운영 콘솔 홈이 새 요약 카드와 빠른 진입 링크를 함께 노출한다', async () => {
  getSessionUserMock.mockResolvedValueOnce({
    id: 'admin-1',
    nickname: 'operator',
    status: 'active',
    permissions: ['board.manage', 'member.manage', 'moderation.manage'],
  });

  const html = renderToStaticMarkup(await AdminHomePage());

  expect(html).toContain('권한 있는 모듈 수');
  expect(html).toContain('시스템 상태');
  expect(html).toContain('대기 중인 신고');
  expect(html).toContain('게시판 관리');
});
```

- [ ] **Step 2: 관리자 회귀를 전부 실행한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-nav.spec.tsx admin-pages.spec.tsx public-pages.spec.tsx`
Expected: PASS

- [ ] **Step 3: 타입과 빌드를 다시 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc typecheck`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc build`
Expected: PASS

- [ ] **Step 4: 최종 커밋을 남긴다**

```bash
git add \
  apps/frontend-pc/app/admin \
  apps/frontend-pc/components/admin \
  apps/frontend-pc/tests/admin-pages.spec.tsx \
  apps/frontend-pc/tests/admin-nav.spec.tsx
git commit -m "feat: refresh the admin console visual system"
```
