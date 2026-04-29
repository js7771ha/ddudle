# DDudle 전 테이블 bigint auto increment ID 전환 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 전 테이블의 문자열 `cuid()` PK/FK를 `BigInt @id @default(autoincrement())`로 전환하고, API/프런트/테스트를 숫자 ID 기준으로 재정렬한다.

**Architecture:** Prisma 스키마를 전면 bigint 구조로 바꾼 뒤 로컬 DB를 reset/reseed 한다. 그 다음 백엔드 serializer가 `bigint -> number` 변환을 담당하게 만들고, 마지막으로 프런트 타입과 fixture를 숫자 ID로 전환한다.

**Tech Stack:** Prisma, NestJS, Next.js App Router, React 19, TypeScript, Jest e2e, Vitest SSR, MySQL

---

### Task 1: 숫자 ID 계약을 테스트와 공유 타입에서 먼저 고정

**Files:**
- Modify: `packages/shared-types/src/api.ts`
- Modify: `packages/shared-types/src/auth.ts`
- Modify: `apps/frontend-pc/tests/public-pages.spec.tsx`
- Modify: `apps/frontend-pc/tests/admin-pages.spec.tsx`
- Modify: `apps/api/test/boards.e2e-spec.ts`
- Modify: `apps/api/test/admin-authz.e2e-spec.ts`

- [ ] **Step 1: 공유 타입의 문자열 ID를 number 계약으로 바꾼다**

예시:

```ts
export type PublicBoardPostSummary = {
  id: number;
  title: string;
  authorName: string;
  createdAt: string;
  commentCount: number;
};

export type SessionUser = {
  id: number;
  nickname: string;
  status: 'pending_verification' | 'active' | 'suspended';
  permissions: string[];
};
```

- [ ] **Step 2: 프런트 SSR 테스트 fixture를 숫자 ID 기준으로 먼저 바꾼다**

예시:

```ts
{
  id: 101,
  title: '첫 글',
  authorName: '작성자',
  createdAt: '2026-04-16T12:00:00.000Z',
  commentCount: 2,
}
```

상세 글 fixture도:
- `post.id: 101`
- `comment.id: 201`

관리자 fixture도:
- `board.id: 11`
- `member.id: 21`
- `report.id: 31`

- [ ] **Step 3: API e2e 기대값도 숫자 ID 기준으로 먼저 바꾼다**

`boards.e2e-spec.ts`, `admin-authz.e2e-spec.ts`에서:
- 문자열 `id`
- `userId`
- `boardId`
- `postId`
- `targetId`
전부 숫자 기대값으로 전환

- [ ] **Step 4: 타깃 테스트가 실제로 red가 되는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- public-pages.spec.tsx admin-pages.spec.tsx`
Expected: FAIL because current API/serializers still return string IDs

Run: `pnpm --filter @ddudle/api test -- boards.e2e-spec.ts admin-authz.e2e-spec.ts`
Expected: FAIL because Prisma schema/serializers still use string IDs

- [ ] **Step 5: 계약 변경만 먼저 커밋한다**

```bash
git add \
  packages/shared-types/src/api.ts \
  packages/shared-types/src/auth.ts \
  apps/frontend-pc/tests/public-pages.spec.tsx \
  apps/frontend-pc/tests/admin-pages.spec.tsx \
  apps/api/test/boards.e2e-spec.ts \
  apps/api/test/admin-authz.e2e-spec.ts
git commit -m "숫자 ID 전환 계약을 테스트와 공유 타입에 먼저 고정한다"
```

Constraint: 구현 전에 API/프런트가 숫자 ID를 기대하도록 먼저 잠가야 한다
Rejected: 스키마부터 먼저 바꾸기 | red 원인이 계약 미반영인지 구현 미반영인지 분리하기 어렵다
Confidence: high
Scope-risk: moderate
Directive: 새 테스트에 문자열 ID fixture를 남기지 않는다
Tested: 타깃 프런트/API 테스트 red 확인

### Task 2: Prisma 스키마를 전면 bigint 구조로 전환하고 로컬 reset 전략을 고정

**Files:**
- Modify: `apps/api/prisma/schema.prisma`
- Create: `apps/api/prisma/migrations/<timestamp>_bigint_id_reset/migration.sql`
- Modify: `apps/api/prisma/seed.ts`

- [ ] **Step 1: 모든 PK/FK를 BigInt로 바꾼다**

예시:

```prisma
model User {
  id   BigInt @id @default(autoincrement())
  ...
}

model Post {
  id       BigInt @id @default(autoincrement())
  boardId  BigInt
  authorId BigInt
  ...
}
```

조인 테이블도:

```prisma
model UserRole {
  userId BigInt
  roleId BigInt
  @@id([userId, roleId])
}
```

다형 참조 필드도:
- `Report.targetId BigInt`
- `ModerationAction.targetId BigInt`

- [ ] **Step 2: migration SQL은 재생성 전략에 맞게 정리한다**

현재는 데이터 보존이 필요 없으므로:
- 기존 DB를 reset/reseed 할 수 있는 구조여야 한다
- migration은 새 스키마 기준으로 clean create가 가능해야 한다

필요 시 새 migration만으로 재구성하고, 중간 호환용 데이터 복사 코드는 만들지 않는다.

- [ ] **Step 3: seed를 bigint 기준으로 맞춘다**

seed에서 직접 ID를 넣는 부분이 있다면 숫자 기준으로 바꾸고,
관계 생성 시 bigint FK 타입에 맞는 구조를 유지한다.

- [ ] **Step 4: Prisma generate와 reset이 가능한지 확인한다**

Run: `pnpm --filter @ddudle/api prisma:generate`
Expected: PASS

Run: `pnpm --filter @ddudle/api exec prisma migrate reset --force`
Expected: PASS and seed completes

- [ ] **Step 5: 스키마/reset 전략을 커밋한다**

```bash
git add \
  apps/api/prisma/schema.prisma \
  apps/api/prisma/migrations \
  apps/api/prisma/seed.ts
git commit -m "모든 테이블의 PK와 FK를 bigint 구조로 전환한다"
```

Constraint: 로컬 데이터 보존 없이 reset/reseed 전략으로 단순 전환해야 한다
Rejected: 문자열 ID -> bigint 매핑 이행 코드 | 이번 범위에 불필요하게 복잡하다
Confidence: high
Scope-risk: broad
Directive: 다형 참조는 bigint로 저장하되 FK 제약을 걸지 않는다
Tested: `pnpm --filter @ddudle/api prisma:generate`
Tested: `pnpm --filter @ddudle/api exec prisma migrate reset --force`

### Task 3: 백엔드 서비스/직렬화/DTO를 bigint 내부 + number 외부 계약으로 전환

**Files:**
- Modify: `apps/api/src/modules/auth/auth.service.ts`
- Modify: `apps/api/src/modules/users/users.service.ts`
- Modify: `apps/api/src/modules/users/permissions.service.ts`
- Modify: `apps/api/src/modules/boards/boards.service.ts`
- Modify: `apps/api/src/modules/posts/posts.service.ts`
- Modify: `apps/api/src/modules/comments/comments.service.ts`
- Modify: `apps/api/src/modules/reports/reports.service.ts`
- Modify: `apps/api/src/modules/moderation/moderation.service.ts`
- Modify: `apps/api/src/modules/admin/*.service.ts`
- Modify: `apps/api/src/modules/uploads/uploads.service.ts`
- Test: `apps/api/test/*.spec.ts`

- [ ] **Step 1: 공통 직렬화 helper를 정한다**

예시:

```ts
function toNumberId(value: bigint | number): number {
  return typeof value === 'bigint' ? Number(value) : value;
}
```

이 helper를 서비스별 serializer에서 재사용한다.

- [ ] **Step 2: 모든 응답 serializer가 bigint를 number로 변환하게 한다**

주의 대상:
- `id`
- `boardId`
- `postId`
- `userId`
- `reportId`
- `targetId`

직접 Prisma model을 `return`하지 말고 명시적으로 응답 객체를 만든다.

- [ ] **Step 3: raw query typing과 업로드/리포트/모더레이션 경계를 맞춘다**

특히:
- `uploads.service.ts`의 raw SQL result typing
- `Report.targetId`
- `ModerationAction.targetId`

모두 숫자 ID 계약으로 재정의한다.

- [ ] **Step 4: API e2e를 green으로 만든다**

Run: `pnpm --filter @ddudle/api test`
Expected: PASS

Run: `pnpm --filter @ddudle/api typecheck`
Expected: PASS

- [ ] **Step 5: 백엔드 직렬화 전환을 커밋한다**

```bash
git add apps/api/src apps/api/test
git commit -m "백엔드 응답을 bigint 내부와 number 외부 계약으로 맞춘다"
```

Constraint: bigint는 JSON 직렬화되지 않으므로 서비스 응답 전에 반드시 number로 내려야 한다
Rejected: API에서 문자열 ID 유지 | 사용자 요구와 어긋나고 타입 체계가 이원화된다
Confidence: high
Scope-risk: broad
Directive: Prisma 객체를 직렬화 helper 없이 직접 응답하지 않는다
Tested: `pnpm --filter @ddudle/api test`
Tested: `pnpm --filter @ddudle/api typecheck`

### Task 4: 프런트 타입과 route boundary를 숫자 ID 계약으로 전환

**Files:**
- Modify: `packages/shared-types/src/api.ts`
- Modify: `packages/shared-types/src/auth.ts`
- Modify: `packages/shared-api/src/*`
- Modify: `apps/frontend-pc/lib/api.ts`
- Modify: `apps/frontend-mobile/lib/api.ts` or related fetch wrappers
- Modify: relevant page/components consuming IDs

- [ ] **Step 1: 프런트 모델 ID를 숫자로 통일한다**

예시:

```ts
export type PublicComment = {
  id: number;
  authorName: string;
  ...
};
```

관리자 타입도:
- `AdminBoard.id: number`
- `AdminMember.id: number`
- `AdminReport.id: number`

- [ ] **Step 2: route param 경계는 문자열로 유지한다**

페이지 컴포넌트에서는:
- `params.postId`는 계속 `string`
- API 응답의 `post.id`는 `number`

즉 URL과 데이터 모델을 혼동하지 않게 유지한다.

- [ ] **Step 3: 숫자 ID를 기대하는 fixture와 form payload를 맞춘다**

관리자/공개/댓글/신고 폼 모두 숫자 ID 기준으로 갱신한다.

- [ ] **Step 4: 프런트 타입체크와 SSR 테스트를 green으로 만든다**

Run: `pnpm --filter @ddudle/frontend-pc test`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc typecheck`
Expected: PASS

- [ ] **Step 5: 프런트 타입 전환을 커밋한다**

```bash
git add packages/shared-types packages/shared-api apps/frontend-pc apps/frontend-mobile
git commit -m "프런트 전역 타입을 숫자 ID 계약에 맞춘다"
```

### Task 5: fixture, seed smoke, 회귀 테스트를 숫자 ID 기준으로 마무리

**Files:**
- Modify: remaining frontend/backend tests
- Verify only

- [ ] **Step 1: 남은 문자열 fixture를 제거한다**

검색 기준:
- `"post-1"`
- `"user-1"`
- `"board-1"`
- `"comment-1"`

숫자 fixture로 교체한다.

- [ ] **Step 2: 핵심 회귀를 다시 확인한다**

Run: `pnpm --filter @ddudle/api test`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc test`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc build`
Expected: PASS

- [ ] **Step 3: 로컬 DB reset 이후 smoke를 확인한다**

점검 항목:
- 관리자 계정 생성 여부
- 게시판 목록 조회
- 게시글/댓글 작성 흐름
- 신고/운영 콘솔 기본 진입

- [ ] **Step 4: 최종 보고를 정리한다**

최종 보고에 포함할 것:
- 변경 파일
- reset/reseed 필요 여부
- bigint -> number 직렬화 원칙
- 다형 참조 처리 방식
- 남은 리스크
