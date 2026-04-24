# DDudle PC/Mobile Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split the current community UI into a fixed-width desktop canvas and a deliberately reflowed mobile layout while preserving the existing visual theme and feature set.

**Architecture:** Keep a single Next.js app-router tree and a shared design system, but move layout behavior into explicit desktop and mobile rules. The root layout, header, page shells, and right rail will be updated to respect a fixed desktop frame and a one-column mobile flow without introducing separate route implementations.

**Tech Stack:** Next.js app router, React 19, inline style-heavy page components, shared `globals.css`, Docker Compose runtime, Vitest SSR tests

---

### Task 1: Lock layout expectations with failing tests

**Files:**
- Modify: `apps/web/tests/public-pages.spec.tsx`
- Modify: `apps/web/tests/smoke.spec.tsx`
- Test: `apps/web/tests/public-pages.spec.tsx`
- Test: `apps/web/tests/smoke.spec.tsx`

- [ ] **Step 1: Add failing assertions for the desktop shell and top board nav**

```ts
expect(html).toContain('상단 게시판 네비게이션');
expect(html).toContain('전체 게시판');
expect(html).toContain('통합 검색');
expect(html).toContain('마이페이지');
expect(html).not.toContain('sidebar-left');
```

- [ ] **Step 2: Run the targeted test file to verify the new expectations fail first**

Run: `pnpm --filter @ddudle/web test -- public-pages.spec.tsx smoke.spec.tsx`
Expected: FAIL on the newly added layout expectations

- [ ] **Step 3: Keep the failing expectations and commit the red test state only if working in an isolated task branch**

```bash
git add apps/web/tests/public-pages.spec.tsx apps/web/tests/smoke.spec.tsx
git commit -m "test: lock the PC/mobile layout split expectations"
```

- [ ] **Step 4: If working in the shared branch, skip the commit and continue directly to implementation**

No code block needed. This step exists to keep the task sequence explicit.

### Task 2: Convert the root shell to a fixed desktop canvas plus mobile single-column flow

**Files:**
- Modify: `apps/web/app/layout.tsx`
- Modify: `apps/web/app/globals.css`
- Test: `apps/web/tests/public-pages.spec.tsx`
- Test: `apps/web/tests/smoke.spec.tsx`

- [ ] **Step 1: Update the root layout to remove the left rail from the page shell**

```tsx
<div className="app-container">
  <main className="main-content">{children}</main>
  <SidebarRight />
</div>
```

- [ ] **Step 2: Keep the global top leaderboard wrapper addressable for route-specific hiding**

```tsx
<div id="global-top-leaderboard-shell" style={{ maxWidth: '1600px', margin: '0 auto', padding: '12px 16px 0 16px' }}>
  <AdBanner type="top" id="global-top-leaderboard" />
</div>
```

- [ ] **Step 3: Replace the desktop grid shell in `globals.css` with a fixed-width two-column desktop layout**

```css
.app-container {
  max-width: 1600px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--right-width);
  gap: 24px;
  padding: 24px;
}
```

- [ ] **Step 4: Add mobile collapse rules that force a single-column flow**

```css
@media (max-width: 1400px) {
  .app-container { grid-template-columns: 1fr; }
  .sidebar-right { display: none; }
}

@media (max-width: 1000px) {
  .app-container { grid-template-columns: 1fr; padding: 12px; gap: 0; }
}
```

- [ ] **Step 5: Run layout tests after the shell change**

Run: `pnpm --filter @ddudle/web test -- public-pages.spec.tsx smoke.spec.tsx`
Expected: the shell-related expectations now pass or move to the next missing piece

- [ ] **Step 6: Commit the shell split**

```bash
git add apps/web/app/layout.tsx apps/web/app/globals.css apps/web/tests/public-pages.spec.tsx apps/web/tests/smoke.spec.tsx
git commit -m "feat: split the shell into fixed desktop and stacked mobile layouts"
```

### Task 3: Move left navigation into the header-level board nav

**Files:**
- Modify: `apps/web/components/site-header.tsx`
- Modify: `apps/web/app/layout.tsx`
- Modify: `apps/web/components/sidebar-left.tsx`
- Test: `apps/web/tests/public-pages.spec.tsx`

- [ ] **Step 1: Expand `SiteHeader` props so it accepts board summaries**

```ts
type SiteHeaderProps = {
  boards: { slug: string; name: string }[];
  canAccessAdmin: boolean;
};
```

- [ ] **Step 2: Render the compact board nav strip under the primary header row**

```tsx
<div style={{ maxWidth: '1600px', margin: '0 auto', padding: '0 24px', borderTop: '1px solid rgba(255,255,255,0.18)', background: 'var(--primary)' }}>
  <nav aria-label="상단 게시판 네비게이션" style={{ display: 'flex', alignItems: 'center', gap: '10px', overflowX: 'auto', whiteSpace: 'nowrap', minHeight: '52px' }}>
    <Link href="/" style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary)', padding: '8px 12px', borderRadius: '999px', backgroundColor: 'rgba(255,255,255,0.95)' }}>
      전체 게시판
    </Link>
    {boards.map((board) => (
      <Link key={board.slug} href={`/boards/${board.slug}`} style={{ fontSize: '13px', fontWeight: 600, color: '#ffffff', padding: '8px 10px', borderRadius: '999px' }}>
        {board.name}
      </Link>
    ))}
    <span style={{ width: '1px', alignSelf: 'stretch', background: 'rgba(255,255,255,0.28)', margin: '8px 4px' }} />
    <Link href="/search" style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff', padding: '8px 10px' }}>통합 검색</Link>
    <Link href="/mypage" style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff', padding: '8px 10px' }}>마이페이지</Link>
  </nav>
</div>
```

- [ ] **Step 3: Stop rendering the left sidebar from the root layout**

```tsx
<SiteHeader boards={boards.items} canAccessAdmin={canAccessAdmin} />
```

- [ ] **Step 4: Leave `sidebar-left.tsx` unused or trim it only after all references are gone**

```bash
rg -n "SidebarLeft" apps/web
```

Expected: no runtime reference remains in the root layout

- [ ] **Step 5: Run the public page tests again**

Run: `pnpm --filter @ddudle/web test -- public-pages.spec.tsx`
Expected: header navigation expectations pass

- [ ] **Step 6: Commit the navigation migration**

```bash
git add apps/web/components/site-header.tsx apps/web/app/layout.tsx apps/web/tests/public-pages.spec.tsx
git commit -m "feat: move board navigation from the left rail into the header shell"
```

### Task 4: Align home, board, post, login, and mypage surfaces to the new desktop/mobile policy

**Files:**
- Modify: `apps/web/app/page.tsx`
- Modify: `apps/web/app/boards/[slug]/page.tsx`
- Modify: `apps/web/app/boards/[slug]/layout.tsx`
- Modify: `apps/web/app/posts/[postId]/page.tsx`
- Modify: `apps/web/app/login/page.tsx`
- Modify: `apps/web/app/mypage/page.tsx`
- Modify: `apps/web/components/forms/login-form.tsx`
- Modify: `apps/web/components/post-list.tsx`
- Test: `apps/web/tests/auth-guard.spec.tsx`
- Test: `apps/web/tests/public-pages.spec.tsx`

- [ ] **Step 1: Keep home and board pages within the fixed desktop frame but remove desktop-only assumptions from their headers**

```tsx
<header style={{ marginBottom: '24px', borderBottom: '2px solid var(--primary)', paddingBottom: '12px' }}>
  <h1 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 8px 0' }}>커뮤니티 홈</h1>
</header>
```

- [ ] **Step 2: Ensure board pages do not render top ad slots**

```tsx
// remove board-top / board-bottom ad slots from app/boards/[slug]/page.tsx
```

- [ ] **Step 3: Keep board-route-level hiding of the global top ad shell**

```tsx
<style>{`
  #global-top-leaderboard-shell {
    display: none;
  }
`}</style>
```

- [ ] **Step 4: Keep post detail typography compact and consistent with the shared 13px baseline**

```tsx
<div style={{ fontSize: '13px', lineHeight: 1.8, color: 'var(--text-primary)', minHeight: '400px', padding: '10px 0' }}>
  ...
</div>
```

- [ ] **Step 5: Keep login and mypage in board-style framed panels rather than floating cards**

```tsx
<section style={{ background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '10px', padding: '24px' }}>
  ...
</section>
```

- [ ] **Step 6: Make sure the post page still renders the auth gate and comment form correctly**

```tsx
{!user ? <p>로그인하고 이메일 인증을 완료해야 댓글을 작성할 수 있습니다.</p> : null}
{user && user.status !== 'active' ? <AuthGateMessage status={user.status} /> : null}
{user?.status === 'active' ? <CommentForm canWrite postId={postId} /> : null}
```

- [ ] **Step 7: Run the web SSR/auth tests after the page-surface alignment**

Run: `pnpm --filter @ddudle/web test -- auth-guard.spec.tsx public-pages.spec.tsx smoke.spec.tsx`
Expected: all three files pass

- [ ] **Step 8: Commit the page-surface alignment**

```bash
git add apps/web/app/page.tsx apps/web/app/boards/[slug]/page.tsx apps/web/app/boards/[slug]/layout.tsx apps/web/app/posts/[postId]/page.tsx apps/web/app/login/page.tsx apps/web/app/mypage/page.tsx apps/web/components/forms/login-form.tsx apps/web/components/post-list.tsx apps/web/tests/auth-guard.spec.tsx apps/web/tests/public-pages.spec.tsx apps/web/tests/smoke.spec.tsx
git commit -m "feat: align public pages with the fixed desktop and mobile layout policy"
```

### Task 5: Validate runtime behavior on desktop and mobile breakpoints

**Files:**
- Modify: `apps/web/tests/e2e/public-read.spec.ts`
- Modify: `apps/web/tests/e2e/member-write.spec.ts`
- Test: `apps/web/tests/e2e/public-read.spec.ts`
- Test: `apps/web/tests/e2e/member-write.spec.ts`

- [ ] **Step 1: Add desktop assertions for fixed-shell navigation visibility**

```ts
await page.setViewportSize({ width: 1440, height: 1024 });
await expect(page.getByRole('navigation', { name: '상단 게시판 네비게이션' })).toBeVisible();
await expect(page.getByRole('link', { name: '통합 검색' })).toBeVisible();
```

- [ ] **Step 2: Add mobile assertions for stacked layout behavior**

```ts
await page.setViewportSize({ width: 390, height: 844 });
await expect(page.getByRole('navigation', { name: '상단 게시판 네비게이션' })).toBeVisible();
await expect(page.locator('.sidebar-right')).toBeHidden();
```

- [ ] **Step 3: Run the targeted E2E coverage**

Run: `pnpm --filter @ddudle/web test:e2e -- public-read.spec.ts member-write.spec.ts`
Expected: PASS on both desktop and mobile assertions

- [ ] **Step 4: Commit the verification coverage**

```bash
git add apps/web/tests/e2e/public-read.spec.ts apps/web/tests/e2e/member-write.spec.ts
git commit -m "test: cover desktop and mobile layout behavior in e2e flows"
```

### Task 6: Final verification and runtime proof

**Files:**
- Modify: none unless verification reveals defects
- Test: full `@ddudle/web` suite

- [ ] **Step 1: Run the full web test suite**

Run: `pnpm --filter @ddudle/web test`
Expected: PASS

- [ ] **Step 2: Run a production build**

Run: `pnpm --filter @ddudle/web build`
Expected: PASS

- [ ] **Step 3: Rebuild the runtime image and restart the service**

Run: `docker compose up -d --build web nginx`
Expected: `web` and `nginx` recreate cleanly

- [ ] **Step 4: Confirm the live runtime responds**

Run: `curl -I -s http://127.0.0.1:8020/`
Expected: `HTTP/1.1 200 OK`

- [ ] **Step 5: Confirm the board route hides top ads while the shell stays intact**

Run: `curl -s http://127.0.0.1:8020/boards/free | rg -n "global-top-leaderboard|ad-banner-container ad-top"`
Expected: no visible board-level top ad content in the board route response

- [ ] **Step 6: Commit the verified layout split**

```bash
git add -A
git commit -m "feat: ship the fixed-desktop and stacked-mobile community shell"
```
