# DDudle 게시판별 상세 광고 노출 정책 재설계 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 게시판 광고 정책을 `boardTopAd`, `boardListMiddleAd`, `postTopAd`, `postBottomAd` 4개 필드로 재정의하고, 게시판 목록과 상세 글 페이지에서 해당 정책에 따라 광고 배너 노출을 제어한다.

**Architecture:** Prisma 스키마와 migration에서 기존 3개 광고 필드를 4개 정책으로 이관한 뒤, 관리자 API/공개 API/공유 타입을 새 계약으로 통일한다. 프런트는 게시판 페이지와 상세 글 페이지에서 광고 정책을 조건부 렌더링하고, 상세 글의 기존 `pc-post-inline` 위치는 제거한다.

**Tech Stack:** Prisma, NestJS, Next.js App Router, React 19, TypeScript, Vitest SSR tests, Jest e2e tests

---

### Task 1: 광고 정책 4필드 계약을 테스트와 스키마 변경 대상으로 먼저 고정

**Files:**
- Modify: `packages/shared-types/src/api.ts`
- Modify: `apps/frontend-pc/tests/public-pages.spec.tsx`
- Modify: `apps/api/test/boards.e2e-spec.ts`
- Modify: `apps/api/test/admin-authz.e2e-spec.ts`

- [ ] **Step 1: 공유 API 타입에서 광고 정책 계약을 4개 필드로 먼저 바꾼다**

```ts
export type BoardAdPolicy = {
  boardSlug: string;
  boardTopAd: boolean;
  boardListMiddleAd: boolean;
  postTopAd: boolean;
  postBottomAd: boolean;
};
```

- [ ] **Step 2: 게시판/상세 페이지 SSR 테스트 기대값을 새 필드 기준으로 먼저 바꾼다**

`apps/frontend-pc/tests/public-pages.spec.tsx`의 mock payload와 기대값을 다음 기준으로 조정한다.

```ts
adPolicy: {
  boardSlug: 'free',
  boardTopAd: true,
  boardListMiddleAd: false,
  postTopAd: true,
  postBottomAd: true,
}
```

상세 글 페이지 기대값:
- 제목 위 게시판 광고가 조건부로 렌더링되는 마커
- 제목 아래 본문 상단 광고가 조건부로 렌더링되는 마커
- 본문 하단 광고가 조건부로 렌더링되는 마커
- `pc-post-inline` 마커가 사라져야 함

- [ ] **Step 3: API 테스트의 광고 정책 기대값도 4개 필드 기준으로 먼저 바꾼다**

`apps/api/test/boards.e2e-spec.ts`
- 게시판 페이지 응답 `adPolicy`가
  - `boardTopAd`
  - `boardListMiddleAd`
  - `postTopAd`
  - `postBottomAd`
  를 포함하도록 기대값을 변경한다.

`apps/api/test/admin-authz.e2e-spec.ts`
- 관리자 보드 create/update/list/detail 응답에서 4개 필드를 기대한다.

- [ ] **Step 4: 타깃 테스트가 새 계약 때문에 실패하는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- public-pages.spec.tsx`
Expected: FAIL because 상세 글과 게시판 페이지가 아직 새 광고 정책 필드를 모른다

Run: `pnpm --filter @ddudle/api test -- boards.e2e-spec.ts admin-authz.e2e-spec.ts`
Expected: FAIL because API 직렬화와 스키마가 아직 구계약을 사용한다

- [ ] **Step 5: 계약 변경만 스테이징하고 커밋한다**

```bash
git add \
  packages/shared-types/src/api.ts \
  apps/frontend-pc/tests/public-pages.spec.tsx \
  apps/api/test/boards.e2e-spec.ts \
  apps/api/test/admin-authz.e2e-spec.ts
git commit -m "상세 글 광고 정책 4필드 계약을 먼저 고정한다"
```

Constraint: 광고 위치 의미를 테스트 단계부터 명확히 분리해야 한다
Rejected: 구현부터 먼저 바꾸기 | 회귀 원인이 타입/응답/렌더링 중 어디인지 분리하기 어렵다
Confidence: high
Scope-risk: moderate
Directive: 기존 `showTopAd` 계열 이름은 더 이상 새 테스트에 남기지 않는다
Tested: 타깃 프런트/API 테스트 red 확인

### Task 2: Prisma 스키마와 migration으로 광고 정책 필드를 4개 구조로 이관

**Files:**
- Modify: `apps/api/prisma/schema.prisma`
- Create: `apps/api/prisma/migrations/<timestamp>_redesign_board_ad_policy/migration.sql`
- Modify: `apps/api/prisma/seed.ts`

- [ ] **Step 1: Prisma 스키마에서 BoardPolicy 광고 필드를 재정의한다**

기존:
- `showTopAd`
- `showListMiddleAd`
- `showBottomAd`

신규:
- `boardTopAd Boolean @default(false)`
- `boardListMiddleAd Boolean @default(false)`
- `postTopAd Boolean @default(false)`
- `postBottomAd Boolean @default(false)`

- [ ] **Step 2: migration SQL에서 기존 값을 새 필드로 이관한다**

이관 규칙:
- `showTopAd` → `boardTopAd`
- `showListMiddleAd` → `boardListMiddleAd`
- `showBottomAd` → `postBottomAd`
- `postTopAd`는 `false`

예시 SQL 흐름:

```sql
ALTER TABLE `BoardPolicy`
  ADD COLUMN `boardTopAd` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `boardListMiddleAd` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `postTopAd` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `postBottomAd` BOOLEAN NOT NULL DEFAULT false;

UPDATE `BoardPolicy`
SET
  `boardTopAd` = `showTopAd`,
  `boardListMiddleAd` = `showListMiddleAd`,
  `postBottomAd` = `showBottomAd`,
  `postTopAd` = false;

ALTER TABLE `BoardPolicy`
  DROP COLUMN `showTopAd`,
  DROP COLUMN `showListMiddleAd`,
  DROP COLUMN `showBottomAd`;
```

- [ ] **Step 3: seed 데이터도 새 필드명 기준으로 맞춘다**

기존 관리자/보드 seed에서 새 4개 필드만 사용하게 수정한다.

- [ ] **Step 4: Prisma generate와 관련 테스트가 도는지 확인한다**

Run: `pnpm --filter @ddudle/api prisma:generate`
Expected: PASS

- [ ] **Step 5: 스키마/migration/seed를 커밋한다**

```bash
git add \
  apps/api/prisma/schema.prisma \
  apps/api/prisma/migrations \
  apps/api/prisma/seed.ts
git commit -m "게시판 광고 정책을 4개 필드 구조로 이관한다"
```

Constraint: 기존 운영 데이터는 새 필드명으로 자연스럽게 이어져야 한다
Rejected: 컬럼 이름만 덮어쓰기 | 데이터 이관 의미를 추적하기 어렵다
Confidence: high
Scope-risk: broad
Directive: migration에서 `postTopAd`의 초기값은 반드시 `false`로 남긴다
Tested: `pnpm --filter @ddudle/api prisma:generate`
Not-tested: 실제 DB 적용은 앱 테스트에서 검증

### Task 3: 관리자 API와 공개 API 직렬화를 새 광고 정책 계약으로 전환

**Files:**
- Modify: `apps/api/src/modules/admin/boards-admin.service.ts`
- Modify: `apps/api/src/modules/admin/dto/create-board.dto.ts`
- Modify: `apps/api/src/modules/admin/dto/update-board.dto.ts`
- Modify: `apps/api/src/modules/boards/boards.service.ts`
- Modify: `apps/api/src/modules/posts/posts.service.ts`
- Test: `apps/api/test/boards.e2e-spec.ts`
- Test: `apps/api/test/admin-authz.e2e-spec.ts`

- [ ] **Step 1: 관리자 DTO와 직렬화 필드를 4개 구조로 바꾼다**

`create-board.dto.ts`, `update-board.dto.ts`의 광고 필드:
- `boardTopAd`
- `boardListMiddleAd`
- `postTopAd`
- `postBottomAd`

`boards-admin.service.ts`의 serialize/payload 함수도 같은 필드만 다루게 수정한다.

- [ ] **Step 2: 게시판 공개 API의 `adPolicy`를 새 구조로 바꾼다**

`apps/api/src/modules/boards/boards.service.ts`

기존:
```ts
adPolicy: {
  boardSlug: board.slug,
  showTopAd: ...,
  showListMiddleAd: ...,
  showBottomAd: ...,
}
```

신규:
```ts
adPolicy: {
  boardSlug: board.slug,
  boardTopAd: board.policy?.boardTopAd ?? false,
  boardListMiddleAd: board.policy?.boardListMiddleAd ?? false,
  postTopAd: board.policy?.postTopAd ?? false,
  postBottomAd: board.policy?.postBottomAd ?? false,
}
```

- [ ] **Step 3: 상세 글 API 응답에도 `adPolicy`를 추가한다**

`apps/api/src/modules/posts/posts.service.ts`

응답 구조:
```ts
return {
  post: { ... },
  comments: ...,
  adPolicy: {
    boardSlug: post.board.slug,
    boardTopAd: post.board.policy?.boardTopAd ?? false,
    boardListMiddleAd: post.board.policy?.boardListMiddleAd ?? false,
    postTopAd: post.board.policy?.postTopAd ?? false,
    postBottomAd: post.board.policy?.postBottomAd ?? false,
  },
};
```

필요 시 `board` include/select에 새 정책 필드를 추가한다.

- [ ] **Step 4: API 테스트를 green으로 만든다**

Run: `pnpm --filter @ddudle/api test -- boards.e2e-spec.ts admin-authz.e2e-spec.ts`
Expected: PASS

Run: `pnpm --filter @ddudle/api typecheck`
Expected: PASS

- [ ] **Step 5: API 직렬화 전환을 커밋한다**

```bash
git add \
  apps/api/src/modules/admin/boards-admin.service.ts \
  apps/api/src/modules/admin/dto/create-board.dto.ts \
  apps/api/src/modules/admin/dto/update-board.dto.ts \
  apps/api/src/modules/boards/boards.service.ts \
  apps/api/src/modules/posts/posts.service.ts \
  apps/api/test/boards.e2e-spec.ts \
  apps/api/test/admin-authz.e2e-spec.ts
git commit -m "광고 정책 응답을 상세 글까지 4개 필드로 통일한다"
```

Constraint: 상세 글 페이지는 자기 응답만으로 광고 위치를 판단할 수 있어야 한다
Rejected: 상세 페이지가 별도 ads API를 추가 호출하게 하기 | SSR 계약이 복잡해지고 지연이 늘어난다
Confidence: high
Scope-risk: moderate
Directive: 공개 API에서 더 이상 `showTopAd` 계열 필드를 반환하지 않는다
Tested: `pnpm --filter @ddudle/api test -- boards.e2e-spec.ts admin-authz.e2e-spec.ts`
Tested: `pnpm --filter @ddudle/api typecheck`

### Task 4: 관리자 생성/수정 폼과 리스트 요약을 4개 광고 스위치 구조로 전환

**Files:**
- Modify: `apps/frontend-pc/components/admin/board-editor-form.tsx`
- Modify: `apps/frontend-pc/components/admin/board-list.tsx`
- Modify: `apps/frontend-pc/components/admin/admin-types.ts`
- Modify: `apps/frontend-pc/components/admin/admin-api.ts`
- Test: `apps/frontend-pc/tests/admin-pages.spec.tsx`

- [ ] **Step 1: 공통 폼의 광고 입력 필드를 2개 그룹/4개 스위치로 바꾼다**

그룹:
- 게시판 광고
  - 게시판 상단
  - 게시판 리스트
- 본문 광고
  - 본문 상단
  - 본문 하단

폼 payload도 새 필드명을 사용하게 바꾼다.

- [ ] **Step 2: 게시판 리스트 요약 문구를 새 구조로 바꾼다**

예시:
- `게시판 광고: 상단 노출 / 리스트 숨김`
- `본문 광고: 상단 숨김 / 하단 노출`

더 이상 예전 `상단`, `목록 중간`, `하단` 축으로 요약하지 않는다.

- [ ] **Step 3: 관리자 페이지 SSR 테스트 기대값을 새 문구 기준으로 갱신한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: PASS

- [ ] **Step 4: 관리자 광고 정책 UI 전환을 커밋한다**

```bash
git add \
  apps/frontend-pc/components/admin/board-editor-form.tsx \
  apps/frontend-pc/components/admin/board-list.tsx \
  apps/frontend-pc/components/admin/admin-types.ts \
  apps/frontend-pc/components/admin/admin-api.ts \
  apps/frontend-pc/tests/admin-pages.spec.tsx
git commit -m "관리자 게시판 광고 설정을 4개 스위치 구조로 바꾼다"
```

### Task 5: 게시판 페이지와 상세 글 페이지의 배너 렌더링을 새 정책에 연결

**Files:**
- Modify: `apps/frontend-pc/app/boards/[slug]/page.tsx`
- Modify: `apps/frontend-pc/app/posts/[postId]/page.tsx`
- Modify: `apps/frontend-pc/lib/api.ts`
- Modify: `packages/shared-types/src/api.ts`
- Possibly modify: `apps/frontend-pc/components/ad-banner.tsx`
- Test: `apps/frontend-pc/tests/public-pages.spec.tsx`

- [ ] **Step 1: 게시판 페이지가 새 광고 정책 필드를 보도록 바꾼다**

게시판 페이지 규칙:
- `boardTopAd === true` → 게시판 상단 배너
- `boardListMiddleAd === true` → 리스트 중간 배너

기존 `showTopAd`/`showListMiddleAd` 참조를 모두 제거한다.

- [ ] **Step 2: 상세 글 페이지 배너 배치를 3지점 구조로 바꾼다**

상세 글 페이지 규칙:
- 제목 위: `boardTopAd`
- 제목 아래(본문 상단): `postTopAd`
- 본문 하단: `postBottomAd`

렌더링 순서:
1. 제목 위 게시판 광고
2. 글 제목/메타
3. 제목 아래 본문 상단 광고
4. 본문 내용
5. 본문 하단 광고

- [ ] **Step 3: 기존 `pc-post-inline`을 제거한다**

필요 시 관련 마커/컴포넌트 호출/조건문을 삭제한다.

- [ ] **Step 4: 공개 페이지 SSR 테스트를 green으로 만든다**

Run: `pnpm --filter @ddudle/frontend-pc test -- public-pages.spec.tsx`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc typecheck`
Expected: PASS

- [ ] **Step 5: 공개 페이지 광고 렌더링 전환을 커밋한다**

```bash
git add \
  apps/frontend-pc/app/boards/[slug]/page.tsx \
  apps/frontend-pc/app/posts/[postId]/page.tsx \
  apps/frontend-pc/lib/api.ts \
  packages/shared-types/src/api.ts \
  apps/frontend-pc/tests/public-pages.spec.tsx
git commit -m "게시판과 상세 글 광고 배치를 새 정책 필드에 연결한다"
```

Constraint: 상세 글 제목 위에는 게시판 광고가, 제목 아래와 본문 하단에는 본문 광고가 배치되어야 한다
Rejected: 기존 `pc-post-inline` 유지 | 위치 의미가 불명확하고 정책 구조와 맞지 않는다
Confidence: high
Scope-risk: moderate
Directive: 상세 글 페이지에서 광고 위치 의미를 다시 합치지 않는다
Tested: `pnpm --filter @ddudle/frontend-pc test -- public-pages.spec.tsx`
Tested: `pnpm --filter @ddudle/frontend-pc typecheck`

### Task 6: 전체 회귀 검증과 마무리

**Files:**
- Verify only

- [ ] **Step 1: API 핵심 회귀를 다시 확인한다**

Run: `pnpm --filter @ddudle/api test -- boards.e2e-spec.ts admin-authz.e2e-spec.ts ads.e2e-spec.ts`
Expected: PASS

Run: `pnpm --filter @ddudle/api typecheck`
Expected: PASS

- [ ] **Step 2: 프런트 핵심 회귀를 다시 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc build`
Expected: PASS

- [ ] **Step 3: 수동 smoke 체크를 수행한다**

브라우저 점검 항목:
- 게시판 관리 화면에서 4개 스위치가 보이는지
- 게시판 리스트 상단/중간 광고가 정책대로 노출되는지
- 상세 글 제목 위/제목 아래/본문 하단 광고가 정책대로 노출되는지
- `pc-post-inline`이 더 이상 보이지 않는지

- [ ] **Step 4: 최종 보고를 정리한다**

최종 보고에 포함할 것:
- 변경 파일
- migration 이관 규칙
- 제거된 `pc-post-inline`
- 남은 리스크
- 검증 결과
