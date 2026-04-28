# DDudle 관리자 게시판 관리 확장 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자 운영 콘솔의 게시판 관리 영역을 정책 일괄 편집 화면에서 운영 허브 구조로 확장하고, 게시판 리스트/숨김·복구/상세 수정/신규 생성 흐름을 추가한다.

**Architecture:** API는 `GET /admin/boards`, `GET /admin/boards/:slug`, `POST /admin/boards`, `PATCH /admin/boards/:slug`, `PATCH /admin/boards/:slug/visibility`까지 확장한다. 프런트는 `/admin/boards`를 리스트 허브로 바꾸고, 공통 `BoardEditorForm`을 중심으로 `/admin/boards/new`와 `/admin/boards/[slug]`를 분리한다. 숨김은 `isActive=false` 기반 소프트 숨김으로만 처리한다.

**Tech Stack:** NestJS admin module, Prisma, Next.js App Router, React 19, TypeScript, Vitest SSR/component tests, 기존 `AdminShell` / `AdminPageHeader` / `AdminSection`

---

### Task 1: 관리자 게시판 허브 계약을 테스트로 먼저 고정

**Files:**
- Modify: `apps/frontend-pc/tests/admin-pages.spec.tsx`
- Modify: `apps/frontend-pc/tests/admin-nav.spec.tsx`
- Modify: `apps/frontend-pc/components/admin/admin-types.ts`
- Test: `apps/frontend-pc/tests/admin-pages.spec.tsx`

- [ ] **Step 1: `/admin/boards`가 리스트 허브로 바뀌는 SSR 기대값을 먼저 추가한다**

```tsx
it('게시판 관리 페이지가 리스트 허브와 새 게시판 액션을 렌더링한다', async () => {
  getSessionUserMock.mockResolvedValueOnce({
    id: 'admin-1',
    nickname: 'operator',
    status: 'active',
    permissions: ['board.manage'],
  });
  fetchMock.mockResolvedValueOnce(
    jsonResponse({
      items: [
        {
          id: 'board-1',
          slug: 'free',
          name: '자유게시판',
          isActive: true,
          sortOrder: 1,
          identityMode: 'NICKNAME',
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
          showTopAd: true,
          showListMiddleAd: false,
          showBottomAd: true,
        },
      ],
    }),
  );

  const html = renderToStaticMarkup(await AdminBoardsPage());

  expect(html).toContain('등록된 게시판');
  expect(html).toContain('새 게시판 추가');
  expect(html).toContain('자유게시판');
  expect(html).toContain('수정');
  expect(html).toContain('숨김');
});
```

- [ ] **Step 2: 신규 페이지와 상세 페이지의 공통 편집 화면 기대값을 테스트에 추가한다**

```tsx
it('신규 게시판 페이지가 편집 폼과 저장 액션을 렌더링한다', async () => {
  getSessionUserMock.mockResolvedValueOnce(createSessionUser({
    permissions: ['board.manage'],
  }));

  const html = renderToStaticMarkup(await AdminBoardNewPage());

  expect(html).toContain('새 게시판');
  expect(html).toContain('data-board-editor-form="true"');
  expect(html).toContain('게시판 생성');
});

it('상세 페이지가 게시판 초기값을 채운 편집 폼을 렌더링한다', async () => {
  getSessionUserMock.mockResolvedValueOnce(createSessionUser({
    permissions: ['board.manage'],
  }));
  fetchMock.mockResolvedValueOnce(
    jsonResponse({
      board: {
        id: 'board-1',
        slug: 'free',
        name: '자유게시판',
        isActive: true,
        sortOrder: 1,
        identityMode: 'NICKNAME',
        readRule: 'PUBLIC',
        writeRule: 'VERIFIED_MEMBER',
        showTopAd: true,
        showListMiddleAd: false,
        showBottomAd: true,
      },
    }),
  );

  const html = renderToStaticMarkup(await AdminBoardDetailPage({
    params: Promise.resolve({ slug: 'free' }),
  }));

  expect(html).toContain('게시판 상세');
  expect(html).toContain('자유게시판');
  expect(html).toContain('data-board-editor-form="true"');
  expect(html).toContain('게시판 저장');
});
```

- [ ] **Step 3: 새 기대값이 실제로 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: FAIL because `/admin/boards` is still `BoardPolicyForm` 중심이고, 신규/상세 페이지가 아직 없다

- [ ] **Step 4: 실패 상태를 유지한 채 테스트/타입 계약만 먼저 커밋한다**

```bash
git add \
  apps/frontend-pc/tests/admin-pages.spec.tsx \
  apps/frontend-pc/components/admin/admin-types.ts
git commit -m "게시판 운영 허브 계약을 구현 전에 고정한다"
```

Constraint: 관리자 게시판 라우트가 리스트·신규·상세 세 갈래로 분리되어야 한다
Rejected: 기존 `BoardPolicyForm`에 생성/수정/숨김을 모두 몰아넣기 | 책임이 다시 뒤엉킨다
Confidence: high
Scope-risk: moderate
Directive: 기능 전환 전에 SSR 기대값을 먼저 잠가서 운영 콘솔 스타일 회귀를 막는다
Tested: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx` (expected fail)

### Task 2: Nest 관리자 API를 게시판 CRUD + 숨김 계약으로 확장

**Files:**
- Modify: `apps/api/src/modules/admin/boards-admin.controller.ts`
- Modify: `apps/api/src/modules/admin/boards-admin.service.ts`
- Create: `apps/api/src/modules/admin/dto/create-board.dto.ts`
- Create: `apps/api/src/modules/admin/dto/update-board.dto.ts`
- Create: `apps/api/src/modules/admin/dto/update-board-visibility.dto.ts`
- Test: `pnpm --filter @ddudle/api test -- boards-admin`

- [ ] **Step 1: 목록/단건/생성/수정/숨김 API를 컨트롤러에 추가한다**

구현 항목:
- `GET /admin/boards`
- `GET /admin/boards/:slug`
- `POST /admin/boards`
- `PATCH /admin/boards/:slug`
- `PATCH /admin/boards/:slug/visibility`

- [ ] **Step 2: 서비스에 `findBoard`, `createBoard`, `updateBoard`, `updateVisibility`를 추가한다**

구현 원칙:
- `slug` 중복은 명시적으로 막는다
- `policy`가 없으면 생성, 있으면 갱신한다
- 숨김/복구는 `isActive`만 토글한다
- 응답은 기존 `serializeBoard()` 형태를 재사용한다

- [ ] **Step 3: DTO를 분리한다**

분리 기준:
- `CreateBoardDto`: 생성 필수값 검증
- `UpdateBoardDto`: 부분 수정 허용
- `UpdateBoardVisibilityDto`: `isActive`만 명시적으로 받는다

- [ ] **Step 4: API 단위 테스트 또는 모듈 테스트로 CRUD 계약을 검증한다**

Run: `pnpm --filter @ddudle/api test -- boards-admin`
Expected: PASS

- [ ] **Step 5: API 확장만 스테이징하고 커밋한다**

```bash
git add \
  apps/api/src/modules/admin/boards-admin.controller.ts \
  apps/api/src/modules/admin/boards-admin.service.ts \
  apps/api/src/modules/admin/dto/create-board.dto.ts \
  apps/api/src/modules/admin/dto/update-board.dto.ts \
  apps/api/src/modules/admin/dto/update-board-visibility.dto.ts
git commit -m "게시판 운영 콘솔에 CRUD와 숨김 계약을 추가한다"
```

Constraint: 공개 서비스의 게시판 노출 규칙은 바꾸지 않고 관리자 API만 넓힌다
Rejected: `PATCH /admin/boards/:slug/policy`만 유지하고 나머지를 프런트 조합으로 해결 | 상세 수정과 생성 책임이 불분명해진다
Confidence: medium
Scope-risk: moderate
Directive: 숨김은 삭제가 아니라 `isActive` 토글로만 유지한다
Tested: `pnpm --filter @ddudle/api test -- boards-admin`
Not-tested: 실제 브라우저에서의 관리자 생성/수정 동선

### Task 3: `/admin/boards`를 리스트 허브로 전환하고 숨김/복구 액션을 붙인다

**Files:**
- Modify: `apps/frontend-pc/app/admin/boards/page.tsx`
- Create: `apps/frontend-pc/components/admin/board-list.tsx`
- Modify: `apps/frontend-pc/components/admin/admin-api.ts`
- Modify: `apps/frontend-pc/components/admin/admin-types.ts`
- Test: `apps/frontend-pc/tests/admin-pages.spec.tsx`

- [ ] **Step 1: 기존 `BoardPolicyForm` 중심 페이지를 리스트 허브 구조로 교체한다**

화면 목표:
- 공통 페이지 헤더
- 우측 `새 게시판 추가` 링크/버튼
- `AdminSection` 안에 게시판 리스트 테이블
- 컬럼: 이름, slug, 상태, sortOrder, 정책 요약, 광고 요약, 액션

- [ ] **Step 2: `BoardList`를 추가하고 `수정`, `숨김/복구` 액션을 분리한다**

구현 원칙:
- `수정`은 `/admin/boards/[slug]`
- `숨김/복구`는 클라이언트 액션으로 `PATCH /admin/boards/:slug/visibility`
- 성공 시 같은 리스트 안에서 상태를 갱신한다

- [ ] **Step 3: 비활성 행 표현과 상태 배지를 추가한다**

예시:
- 활성 → `AdminBadge tone="success"`
- 숨김 → `AdminBadge tone="warning"`
- 비활성 게시판은 행 대비를 약간 낮춘다

- [ ] **Step 4: 관리자 페이지 테스트를 녹색으로 만든다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: PASS

- [ ] **Step 5: 리스트 허브 전환을 커밋한다**

```bash
git add \
  apps/frontend-pc/app/admin/boards/page.tsx \
  apps/frontend-pc/components/admin/board-list.tsx \
  apps/frontend-pc/components/admin/admin-api.ts \
  apps/frontend-pc/components/admin/admin-types.ts \
  apps/frontend-pc/tests/admin-pages.spec.tsx
git commit -m "게시판 관리 화면을 운영 허브 구조로 전환한다"
```

### Task 4: 공통 `BoardEditorForm`을 만들고 신규 생성 페이지를 추가한다

**Files:**
- Create: `apps/frontend-pc/components/admin/board-editor-form.tsx`
- Create: `apps/frontend-pc/app/admin/boards/new/page.tsx`
- Modify: `apps/frontend-pc/components/admin/admin-api.ts`
- Modify: `apps/frontend-pc/components/admin/admin-types.ts`
- Test: `apps/frontend-pc/tests/admin-pages.spec.tsx`

- [ ] **Step 1: 생성/수정 공통 폼 컴포넌트를 만든다**

폼 필드:
- `name`
- `slug`
- `sortOrder`
- `isActive`
- `identityMode`
- `readRule`
- `writeRule`
- `showTopAd`
- `showListMiddleAd`
- `showBottomAd`

계약:
- `mode: 'create' | 'edit'`
- `initialBoard?: AdminBoard`
- `submitLabel`
- `onSubmit`

- [ ] **Step 2: `/admin/boards/new` 페이지를 추가한다**

화면 목표:
- `AdminPageHeader`
- 생성 안내 문구
- `BoardEditorForm`
- 저장 성공 시 `/admin/boards/[slug]` 또는 `/admin/boards`로 이동

- [ ] **Step 3: 생성 흐름 테스트와 타입 계약을 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: PASS

- [ ] **Step 4: 신규 생성 흐름을 커밋한다**

```bash
git add \
  apps/frontend-pc/components/admin/board-editor-form.tsx \
  apps/frontend-pc/app/admin/boards/new/page.tsx \
  apps/frontend-pc/components/admin/admin-api.ts \
  apps/frontend-pc/components/admin/admin-types.ts
git commit -m "새 게시판 생성 화면을 운영 콘솔에 추가한다"
```

### Task 5: 상세 수정 페이지를 추가하고 기존 정책 편집 책임을 옮긴다

**Files:**
- Create: `apps/frontend-pc/app/admin/boards/[slug]/page.tsx`
- Modify: `apps/frontend-pc/components/admin/admin-api.ts`
- Modify: `apps/frontend-pc/components/admin/admin-types.ts`
- Keep or retire: `apps/frontend-pc/components/admin/board-policy-form.tsx`
- Test: `apps/frontend-pc/tests/admin-pages.spec.tsx`

- [ ] **Step 1: `/admin/boards/[slug]` 상세 페이지를 추가한다**

화면 목표:
- 공통 페이지 헤더
- 현재 상태 배지
- `BoardEditorForm`에 초기값 주입
- 저장 / 목록 복귀 액션

- [ ] **Step 2: 수정 저장 API 연결을 붙인다**

구현 원칙:
- 상세 페이지는 서버에서 단건 조회
- 폼 submit은 `PATCH /admin/boards/:slug`
- `slug` 변경이 허용되면 저장 후 새 slug 경로로 이동한다

- [ ] **Step 3: 기존 `BoardPolicyForm`의 책임을 정리한다**

선택 기준:
- 더 이상 사용하지 않으면 삭제
- 일부 하위 제어를 재사용하면 이름과 책임을 `BoardEditorForm` 하위 조각으로 재정리

- [ ] **Step 4: 상세 페이지 테스트와 회귀를 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx admin-nav.spec.tsx public-pages.spec.tsx`
Expected: PASS

- [ ] **Step 5: 상세 수정 흐름을 커밋한다**

```bash
git add \
  apps/frontend-pc/app/admin/boards/[slug]/page.tsx \
  apps/frontend-pc/components/admin/admin-api.ts \
  apps/frontend-pc/components/admin/admin-types.ts \
  apps/frontend-pc/components/admin/board-policy-form.tsx \
  apps/frontend-pc/components/admin/board-editor-form.tsx \
  apps/frontend-pc/tests/admin-pages.spec.tsx
git commit -m "게시판 상세 수정 흐름을 운영 콘솔에 분리한다"
```

### Task 6: 전체 회귀를 검증하고 마무리한다

**Files:**
- Verify only

- [ ] **Step 1: 프런트 회귀를 한 번에 검증한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-nav.spec.tsx admin-pages.spec.tsx public-pages.spec.tsx`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc typecheck`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc build`
Expected: PASS

- [ ] **Step 2: API 회귀를 다시 확인한다**

Run: `pnpm --filter @ddudle/api test`
Expected: PASS

- [ ] **Step 3: 필요 시 로컬 관리자 흐름을 수동 확인한다**

브라우저 점검 항목:
- `/admin/boards` 리스트 노출
- 숨김/복구 버튼 동작
- `/admin/boards/new` 생성
- `/admin/boards/[slug]` 수정

- [ ] **Step 4: 최종 상태를 정리해 보고한다**

최종 보고에 포함할 것:
- 변경 파일
- 삭제/치환된 기존 흐름
- 남은 위험
- 검증 결과
