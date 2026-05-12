# DDudle Auth Pages UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PC 웹의 로그인/회원가입 페이지를 B안 프리미엄 카드형 레이아웃으로 개선하면서 기존 인증 동작과 라우트 흐름은 그대로 유지한다.

**Architecture:** 새 공통 프레임 컴포넌트 `AuthPageShell`을 추가해 로그인/회원가입 페이지의 2패널 레이아웃과 시각 언어를 통일한다. 로그인/회원가입 폼 컴포넌트는 기존 제출 로직을 유지한 채 입력/버튼/오류 메시지 스타일만 카드형 UI에 맞게 정리한다.

**Tech Stack:** Next.js App Router, React 19, TypeScript, inline style 기반 컴포넌트, Vitest SSR tests, 기존 인증 폼 로직(`submitLoginRequest`, `submitRegisterRequest`)

---

## File Structure

- Create: `apps/frontend-pc/components/auth/auth-page-shell.tsx`
  - 로그인/회원가입 페이지 공통 2패널 프레임
- Create: `apps/frontend-pc/tests/auth-pages.spec.tsx`
  - 로그인/회원가입 페이지 SSR 구조 검증
- Modify: `apps/frontend-pc/app/login/page.tsx`
  - 기존 로그인 페이지를 공통 셸 기반으로 재구성
- Modify: `apps/frontend-pc/app/register/page.tsx`
  - 기존 단순 회원가입 페이지를 공통 셸 기반으로 재구성
- Modify: `apps/frontend-pc/components/forms/login-form.tsx`
  - 로그인 폼 카드형 스타일 정리
- Modify: `apps/frontend-pc/components/forms/register-form.tsx`
  - 회원가입 폼 카드형 스타일 정리
- Modify: `apps/frontend-pc/tests/auth-guard.spec.tsx`
  - 제출 요청 형식과 리다이렉트 회귀 테스트 유지
- Modify: `apps/frontend-pc/tests/smoke.spec.tsx`
  - 루트 셸 렌더링과 새 인증 페이지 셸 import 충돌 방지용 navigation mock 유지

---

### Task 1: 공통 인증 페이지 셸과 로그인 페이지 구조를 테스트로 먼저 고정

**Files:**
- Create: `apps/frontend-pc/components/auth/auth-page-shell.tsx`
- Create: `apps/frontend-pc/tests/auth-pages.spec.tsx`
- Modify: `apps/frontend-pc/app/login/page.tsx`
- Test: `apps/frontend-pc/tests/auth-pages.spec.tsx`

- [ ] **Step 1: 로그인 페이지의 새 SSR 구조를 실패 테스트로 먼저 추가**

```tsx
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import LoginPage from '../app/login/page';

describe('auth pages', () => {
  it('renders the premium login shell with hero panel and ad slots preserved', async () => {
    const html = renderToStaticMarkup(
      await LoginPage({
        searchParams: Promise.resolve({}),
      }),
    );

    expect(html).toContain('data-auth-shell="true"');
    expect(html).toContain('data-auth-shell-panel="brand"');
    expect(html).toContain('data-auth-shell-panel="form"');
    expect(html).toContain('검증 회원 커뮤니티에 다시 입장');
    expect(html).toContain('로그인');
    expect(html).toContain('login-top');
    expect(html).toContain('login-bottom');
  });
});
```

- [ ] **Step 2: 새 테스트가 실제로 실패하는지 확인**

Run: `pnpm --filter @ddudle/frontend-pc test -- auth-pages.spec.tsx`
Expected: FAIL because `data-auth-shell` markers and the new hero copy do not exist yet

- [ ] **Step 3: 공통 2패널 셸 컴포넌트를 최소 구현으로 추가**

```tsx
import type { ReactNode } from 'react';

type AuthPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  sideEyebrow: string;
  sideTitle: string;
  sideDescription: string;
  sideItems: string[];
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthPageShell({
  eyebrow,
  title,
  description,
  sideEyebrow,
  sideTitle,
  sideDescription,
  sideItems,
  children,
  footer,
}: AuthPageShellProps) {
  return (
    <main data-auth-shell="true" style={{ display: 'grid', gap: '24px' }}>
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.05fr) minmax(360px, 0.95fr)',
          overflow: 'hidden',
          borderRadius: '24px',
          border: '1px solid rgba(148, 163, 184, 0.18)',
          boxShadow: '0 24px 54px rgba(15, 23, 42, 0.12)',
          background: '#ffffff',
        }}
      >
        <div
          data-auth-shell-panel="brand"
          style={{
            display: 'grid',
            gap: '16px',
            padding: '28px',
            background: 'linear-gradient(160deg, #0f172a, #1d4ed8)',
            color: '#f8fafc',
          }}
        >
          <p style={{ margin: 0, fontSize: '12px', fontWeight: 800, color: '#bfdbfe' }}>{sideEyebrow}</p>
          <h1 style={{ margin: 0, fontSize: '32px', lineHeight: 1.05, letterSpacing: '-0.04em' }}>{sideTitle}</h1>
          <p style={{ margin: 0, color: '#dbeafe', fontSize: '14px', lineHeight: 1.7 }}>{sideDescription}</p>
          <div style={{ display: 'grid', gap: '10px' }}>
            {sideItems.map((item) => (
              <div
                key={item}
                style={{
                  minHeight: '48px',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 14px',
                  borderRadius: '14px',
                  border: '1px solid rgba(255,255,255,0.14)',
                  background: 'rgba(255,255,255,0.08)',
                }}
              >
                {item}
              </div>
            ))}
          </div>
        </div>
        <div
          data-auth-shell-panel="form"
          style={{
            display: 'grid',
            gap: '18px',
            padding: '28px',
            background: '#ffffff',
          }}
        >
          <div style={{ display: 'grid', gap: '6px' }}>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--primary)', fontWeight: 800 }}>{eyebrow}</p>
            <h2 style={{ margin: 0, fontSize: '28px', letterSpacing: '-0.03em' }}>{title}</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.7 }}>{description}</p>
          </div>
          {children}
          {footer}
        </div>
      </section>
    </main>
  );
}
```

- [ ] **Step 4: 로그인 페이지를 공통 셸로 교체하는 최소 구현 추가**

```tsx
import Link from 'next/link';
import { AuthPageShell } from '../../components/auth/auth-page-shell';
import { LoginForm } from '../../components/forms/login-form';
import { AdSlot } from '../../components/ad-slot';

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const verifyTokenValue = resolvedSearchParams?.verifyToken;
  const verifyToken = Array.isArray(verifyTokenValue) ? verifyTokenValue[0] : verifyTokenValue;

  return (
    <main>
      <AdSlot enabled={true} slotId="login-top" />
      <AuthPageShell
        eyebrow="계정"
        title="로그인"
        description="가입한 이메일로 로그인하고 인증 상태를 이어서 확인하세요."
        sideEyebrow="WELCOME BACK"
        sideTitle="검증 회원 커뮤니티에 다시 입장"
        sideDescription="이메일 인증을 마친 회원만 글과 댓글을 작성할 수 있다는 규칙을 자연스럽게 안내합니다."
        sideItems={[
          '인증 회원만 적극 참여 가능',
          '로그인 후 마이페이지 이동',
          '이메일 인증 상태 재확인 가능',
        ]}
        footer={
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '13px' }}>
            계정이 없나요? <Link href="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>회원가입</Link>
          </p>
        }
      >
        <LoginForm verifyToken={verifyToken} />
      </AuthPageShell>
      <AdSlot enabled={true} slotId="login-bottom" />
    </main>
  );
}
```

- [ ] **Step 5: 로그인 페이지 테스트를 다시 실행해 새 구조가 살아나는지 확인**

Run: `pnpm --filter @ddudle/frontend-pc test -- auth-pages.spec.tsx`
Expected: PASS for the login shell structure test

- [ ] **Step 6: 이 단계 변경만 스테이징하고 커밋**

```bash
git add \
  apps/frontend-pc/components/auth/auth-page-shell.tsx \
  apps/frontend-pc/app/login/page.tsx \
  apps/frontend-pc/tests/auth-pages.spec.tsx
git commit -m "feat: add premium auth shell for login page"
```

### Task 2: 회원가입 페이지를 같은 시스템으로 정렬하고 절차 안내를 추가

**Files:**
- Modify: `apps/frontend-pc/app/register/page.tsx`
- Modify: `apps/frontend-pc/tests/auth-pages.spec.tsx`
- Test: `apps/frontend-pc/tests/auth-pages.spec.tsx`

- [ ] **Step 1: 회원가입 페이지의 새 구조를 실패 테스트로 먼저 추가**

```tsx
it('renders the premium register shell with verification flow guidance', async () => {
  const html = renderToStaticMarkup(await RegisterPage());

  expect(html).toContain('data-auth-shell="true"');
  expect(html).toContain('회원가입');
  expect(html).toContain('계정 생성');
  expect(html).toContain('로그인');
  expect(html).toContain('이메일 인증');
  expect(html).toContain('/login');
});
```

- [ ] **Step 2: 새 회원가입 테스트가 실제로 실패하는지 확인**

Run: `pnpm --filter @ddudle/frontend-pc test -- auth-pages.spec.tsx`
Expected: FAIL because the register page still renders a plain heading + form

- [ ] **Step 3: 회원가입 페이지를 동일한 공통 셸 기반으로 교체**

```tsx
import Link from 'next/link';
import { AuthPageShell } from '../../components/auth/auth-page-shell';
import { RegisterForm } from '../../components/forms/register-form';

export default function RegisterPage() {
  return (
    <AuthPageShell
      eyebrow="계정"
      title="회원가입"
      description="핵심 정보만 입력하면 로그인과 이메일 인증 흐름으로 자연스럽게 이어집니다."
      sideEyebrow="MEMBER FLOW"
      sideTitle="가입 후 바로 인증 흐름으로 연결"
      sideDescription="ddudle은 가입만으로 참여가 완료되지 않습니다. 로그인 후 이메일 인증까지 마치면 글쓰기가 활성화됩니다."
      sideItems={[
        '1. 계정 생성',
        '2. 로그인',
        '3. 이메일 인증',
      ]}
      footer={
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '13px' }}>
          이미 계정이 있나요? <Link href="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>로그인</Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthPageShell>
  );
}
```

- [ ] **Step 4: 회원가입 페이지 테스트를 다시 실행해 새 구조가 반영되는지 확인**

Run: `pnpm --filter @ddudle/frontend-pc test -- auth-pages.spec.tsx`
Expected: PASS for both login/register shell structure tests

- [ ] **Step 5: 이 단계 변경만 스테이징하고 커밋**

```bash
git add \
  apps/frontend-pc/app/register/page.tsx \
  apps/frontend-pc/tests/auth-pages.spec.tsx
git commit -m "feat: align register page with premium auth shell"
```

### Task 3: 로그인/회원가입 폼을 카드형 입력 스타일로 정리하고 동작 회귀를 확인

**Files:**
- Modify: `apps/frontend-pc/components/forms/login-form.tsx`
- Modify: `apps/frontend-pc/components/forms/register-form.tsx`
- Modify: `apps/frontend-pc/tests/auth-guard.spec.tsx`
- Test: `apps/frontend-pc/tests/auth-guard.spec.tsx`

- [ ] **Step 1: 폼 스타일 계약과 기존 인증 요청 회귀를 함께 고정하는 테스트 추가**

```tsx
it('keeps login requests unchanged after the UI refresh', async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
  fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }));

  await submitLoginRequest(fetchMock, {
    email: 'member@example.com',
    password: 'Password123!',
  });

  expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: 'member@example.com',
      password: 'Password123!',
    }),
  });
});

it('keeps registration requests unchanged after the UI refresh', async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
  fetchMock.mockResolvedValueOnce(jsonResponse({ verificationToken: 'artifact-token' }));

  await submitRegisterRequest(fetchMock, {
    email: 'member@example.com',
    nickname: 'member',
    password: 'Password123!',
  });

  expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: 'member@example.com',
      nickname: 'member',
      password: 'Password123!',
    }),
  });
});
```

- [ ] **Step 2: 폼 스타일 정리를 실제로 적용한다**

```tsx
return (
  <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
    <label style={fieldLabelStyle}>
      이메일
      <input
        autoComplete="email"
        name="email"
        onChange={(event) => setEmail(event.target.value)}
        required
        style={fieldInputStyle}
        type="email"
        value={email}
      />
    </label>
    <label style={fieldLabelStyle}>
      비밀번호
      <input
        autoComplete="current-password"
        name="password"
        onChange={(event) => setPassword(event.target.value)}
        required
        style={fieldInputStyle}
        type="password"
        value={password}
      />
    </label>
    <button className="btn-primary" disabled={isSubmitting} type="submit" style={submitButtonStyle}>
      {isSubmitting ? '로그인 중...' : '로그인'}
    </button>
    <div style={{ minHeight: '20px' }}>
      {message ? <p aria-live="polite" style={messageStyle}>{message}</p> : null}
    </div>
  </form>
);

const fieldLabelStyle = {
  display: 'grid',
  gap: '8px',
  fontSize: '12px',
  fontWeight: 800,
  color: '#475467',
} satisfies React.CSSProperties;

const fieldInputStyle = {
  boxSizing: 'border-box',
  width: '100%',
  minHeight: '46px',
  padding: '0 14px',
  border: '1px solid #dbe3f0',
  borderRadius: '12px',
  fontSize: '14px',
  background: '#f8fafc',
} satisfies React.CSSProperties;

const submitButtonStyle = {
  width: '100%',
  boxSizing: 'border-box',
  minHeight: '46px',
  padding: '0 16px',
  borderRadius: '12px',
} satisfies React.CSSProperties;

const messageStyle = {
  margin: 0,
  color: 'var(--danger)',
  fontSize: '13px',
} satisfies React.CSSProperties;
```

```tsx
return (
  <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
    <label style={fieldLabelStyle}>
      이메일
      <input
        autoComplete="email"
        name="email"
        onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
        required
        style={fieldInputStyle}
        type="email"
        value={form.email}
      />
    </label>
    <label style={fieldLabelStyle}>
      닉네임
      <input
        name="nickname"
        onChange={(event) => setForm((current) => ({ ...current, nickname: event.target.value }))}
        required
        style={fieldInputStyle}
        value={form.nickname}
      />
    </label>
    <label style={fieldLabelStyle}>
      비밀번호
      <input
        autoComplete="new-password"
        name="password"
        onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
        required
        style={fieldInputStyle}
        type="password"
        value={form.password}
      />
    </label>
    <button className="btn-primary" disabled={isSubmitting} style={submitButtonStyle} type="submit">
      {isSubmitting ? '가입 중...' : '회원가입'}
    </button>
    <div style={{ minHeight: '20px' }}>
      {message ? <p aria-live="polite" style={messageStyle}>{message}</p> : null}
    </div>
  </form>
);
```

- [ ] **Step 3: 인증 요청 회귀와 새 페이지 테스트를 함께 다시 실행**

Run: `pnpm --filter @ddudle/frontend-pc test -- auth-pages.spec.tsx auth-guard.spec.tsx`
Expected: PASS for the refreshed page structure tests and existing request-format tests

- [ ] **Step 4: 전체 프런트 PC 검증 수행**

Run: `pnpm --filter @ddudle/frontend-pc test`
Expected: PASS with all Vitest suites green

Run: `pnpm --filter @ddudle/frontend-pc typecheck`
Expected: PASS with no TypeScript errors

- [ ] **Step 5: 이 단계 변경만 스테이징하고 커밋**

```bash
git add \
  apps/frontend-pc/components/forms/login-form.tsx \
  apps/frontend-pc/components/forms/register-form.tsx \
  apps/frontend-pc/tests/auth-guard.spec.tsx
git commit -m "feat: polish auth form UI without changing auth flows"
```

### Task 4: 실제 서비스 반영과 최종 확인

**Files:**
- Modify: none
- Test: running app container and manual route check

- [ ] **Step 1: 새 UI를 포함한 PC 프런트 이미지를 다시 빌드**

Run: `docker compose up -d --build frontend-pc nginx`
Expected: `frontend-pc` and `nginx` containers recreate successfully

- [ ] **Step 2: HTTP 응답과 수동 페이지 로딩 확인**

Run: `curl -I --max-time 10 http://127.0.0.1:8030/login`
Expected: `HTTP/1.1 200 OK`

Run: `curl -I --max-time 10 http://127.0.0.1:8030/register`
Expected: `HTTP/1.1 200 OK`

- [ ] **Step 3: 브라우저 수동 확인 체크리스트**

```text
1. /login 에서 좌측 브랜딩 패널과 우측 로그인 폼이 2패널 카드로 보이는지 확인
2. /register 에서 동일한 시각 언어가 유지되고 우측 절차 안내가 보이는지 확인
3. 입력창 높이, 버튼 반경, 에러 메시지 위치가 두 페이지에서 일관적인지 확인
4. 로그인/회원가입 제출 동작과 리다이렉트가 기존과 동일한지 확인
```

- [ ] **Step 4: 최종 반영 커밋**

```bash
git add \
  apps/frontend-pc/app/login/page.tsx \
  apps/frontend-pc/app/register/page.tsx \
  apps/frontend-pc/components/auth/auth-page-shell.tsx \
  apps/frontend-pc/components/forms/login-form.tsx \
  apps/frontend-pc/components/forms/register-form.tsx \
  apps/frontend-pc/tests/auth-pages.spec.tsx \
  apps/frontend-pc/tests/auth-guard.spec.tsx \
  apps/frontend-pc/tests/smoke.spec.tsx
git commit -m "feat: redesign auth entry pages with premium card layout"
```

---

## Self-Review

- Spec coverage:
  - 로그인/회원가입 공통 시각 언어: Task 1, Task 2
  - B안 프리미엄 카드형 채택: Task 1, Task 2
  - 회원가입의 인증 절차 중심 보조 패널: Task 2
  - 로그인 광고 슬롯 유지: Task 1
  - 기존 인증 동작 유지: Task 3
- Placeholder scan:
  - `TODO`, `TBD`, “적절히”, “비슷하게” 같은 표현 없음
- Type consistency:
  - 공통 셸 이름은 `AuthPageShell`로 고정
  - 인증 요청 함수 이름은 기존 `submitLoginRequest`, `submitRegisterRequest` 그대로 사용

