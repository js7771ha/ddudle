# DDudle 게시판 3depth 구조 전환 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 게시판을 `대분류 > 중분류 > 게시판` 3depth 트리 구조로 전환하고, URL/관리자 운영/게시글 노출 규칙을 새 구조에 맞게 정리한다.

**Architecture:** 단일 `Board` 테이블에 `depth`, `parentId`, `pathSlug`를 추가해 트리 노드 구조를 만든다. 게시판 페이지는 catch-all 라우트로 1/2/3depth를 처리하고, 하위 노드 존재 여부에 따라 하위 목록 또는 게시글 목록을 선택적으로 노출한다.

**Tech Stack:** Prisma, NestJS, Next.js App Router, React 19, TypeScript, Jest e2e, Vitest SSR

---

### Task 1: 3depth 트리 계약을 테스트와 공유 타입에서 먼저 고정

**Files:**
- Modify: `packages/shared-types/src/api.ts`
- Modify: `apps/frontend-pc/tests/public-pages.spec.tsx`
- Modify: `apps/frontend-pc/tests/admin-pages.spec.tsx`
- Modify: `apps/api/test/boards.e2e-spec.ts`
- Modify: `apps/api/test/admin-authz.e2e-spec.ts`

- [ ] **Step 1: 공유 타입에 트리 노드와 path 기반 응답 계약을 먼저 추가한다**

예시:

```ts
export type PublicBoardNodeSummary = {
  id: number;
  slug: string;
  name: string;
  depth: 1 | 2 | 3;
  pathSlug: string;
  hasChildren: boolean;
};

export type PublicBoardPageResponse = {
  board: {
    id: number;
    slug: string;
    name: string;
    depth: 1 | 2 | 3;
    pathSlug: string;
    identityMode: IdentityMode;
    writeRule: WriteRule;
    hasChildren: boolean;
  };
  children: PublicBoardNodeSummary[];
  posts: PublicBoardPostSummary[];
  adPolicy: BoardAdPolicy;
};
```

- [ ] **Step 2: 프런트 SSR 테스트에서 1/2/3depth path 노출 규칙을 먼저 잠근다**

`apps/frontend-pc/tests/public-pages.spec.tsx`에서:

- 1depth 노드에 하위가 있으면 하위 목록 노출
- 2depth 노드에 하위가 있으면 하위 목록 노출
- 3depth 노드(leaf)는 게시글 목록 노출
- 상세 글 URL은 path 포함 형태를 기대

예시 fixture:

```ts
board: {
  id: 11,
  slug: 'community',
  name: '커뮤니티',
  depth: 1,
  pathSlug: 'community',
  identityMode: 'NICKNAME',
  writeRule: 'VERIFIED_MEMBER',
  hasChildren: true,
}
children: [
  { id: 21, slug: 'hobby', name: '취미', depth: 2, pathSlug: 'community/hobby', hasChildren: true },
]
posts: []
```

- [ ] **Step 3: 관리자 테스트에 트리형 board 계약을 먼저 추가한다**

`apps/frontend-pc/tests/admin-pages.spec.tsx`

- 1depth/2depth/3depth 표시
- `하위 추가` 액션
- slug read-only 기대값

`apps/api/test/admin-authz.e2e-spec.ts`

- board create/update payload/response에 `depth`, `parentId`, `pathSlug` 계약 추가

- [ ] **Step 4: 타깃 테스트가 실제로 red가 되는지 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test -- public-pages.spec.tsx admin-pages.spec.tsx`
Expected: FAIL because current board page/admin page are 1depth flat 구조

Run: `pnpm --filter @ddudle/api test -- boards.e2e-spec.ts admin-authz.e2e-spec.ts`
Expected: FAIL because current schema/API does not know `depth/parentId/pathSlug`

- [ ] **Step 5: 계약 변경만 먼저 커밋한다**

```bash
git add \
  packages/shared-types/src/api.ts \
  apps/frontend-pc/tests/public-pages.spec.tsx \
  apps/frontend-pc/tests/admin-pages.spec.tsx \
  apps/api/test/boards.e2e-spec.ts \
  apps/api/test/admin-authz.e2e-spec.ts
git commit -m "게시판 3depth 트리 계약을 먼저 고정한다"
```

Constraint: 구현 전에 트리 노출 규칙과 관리자 계약을 먼저 잠가야 한다
Rejected: 스키마부터 먼저 바꾸기 | red 원인이 라우트/응답/관리자 중 어디인지 분리하기 어렵다
Confidence: high
Scope-risk: broad
Directive: 새 테스트에 flat board-only 가정을 남기지 않는다
Tested: 타깃 프런트/API 테스트 red 확인

### Task 2: Prisma 스키마를 트리 노드 구조로 확장하고 기존 게시판을 1depth로 이관

**Files:**
- Modify: `apps/api/prisma/schema.prisma`
- Create: `apps/api/prisma/migrations/<timestamp>_board_3depth_tree/migration.sql`

- [ ] **Step 1: `Board`에 `depth`, `parentId`, `pathSlug`를 추가한다**

예시:

```prisma
model Board {
  id        BigInt   @id @default(autoincrement())
  slug      String
  name      String
  depth     Int
  parentId  BigInt?
  pathSlug  String   @unique
  isActive  Boolean  @default(true)
  sortOrder Int      @default(0)

  parent    Board?   @relation(\"BoardTree\", fields: [parentId], references: [id], onDelete: SetNull)
  children  Board[]  @relation(\"BoardTree\")
  policy    BoardPolicy?
  posts     Post[]

  @@unique([depth, parentId, slug])
}
```

- [ ] **Step 2: migration에서 기존 게시판을 1depth 노드로 이관한다**

이관 규칙:
- 기존 모든 board → `depth = 1`
- `parentId = null`
- `pathSlug = slug`

예시 흐름:

```sql
ALTER TABLE `Board`
  ADD COLUMN `depth` INT NOT NULL DEFAULT 1,
  ADD COLUMN `parentId` BIGINT NULL,
  ADD COLUMN `pathSlug` VARCHAR(191) NULL;

UPDATE `Board`
SET `depth` = 1,
    `parentId` = NULL,
    `pathSlug` = `slug`;

ALTER TABLE `Board`
  MODIFY COLUMN `pathSlug` VARCHAR(191) NOT NULL,
  ADD UNIQUE INDEX `Board_pathSlug_key`(`pathSlug`),
  ADD UNIQUE INDEX `Board_depth_parentId_slug_key`(`depth`, `parentId`, `slug`),
  ADD CONSTRAINT `Board_parentId_fkey`
    FOREIGN KEY (`parentId`) REFERENCES `Board`(`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;
```

- [ ] **Step 3: Prisma generate와 migration이 도는지 확인한다**

Run: `pnpm --filter @ddudle/api prisma:generate`
Expected: PASS

Run: `docker compose exec api sh -lc 'cd /app/apps/api && pnpm exec prisma migrate reset --force'`
Expected: PASS

- [ ] **Step 4: 스키마 이관만 커밋한다**

```bash
git add \
  apps/api/prisma/schema.prisma \
  apps/api/prisma/migrations
git commit -m "게시판을 트리 노드 구조로 이관한다"
```

Constraint: 기존 board 데이터는 모두 최상위 1depth 노드로 남겨야 한다
Rejected: 별도 Category/Subcategory 테이블 분리 | CRUD와 라우팅이 과도하게 분산된다
Confidence: high
Scope-risk: broad
Directive: slug 수정 불가 정책을 전제로 `pathSlug`를 설계한다
Tested: `pnpm --filter @ddudle/api prisma:generate`
Tested: 컨테이너 내부 `prisma migrate reset --force`

### Task 3: 백엔드에서 트리 정합성 검증과 3depth 응답 구조를 구현

**Files:**
- Modify: `apps/api/src/modules/boards/boards.service.ts`
- Modify: `apps/api/src/modules/admin/boards-admin.service.ts`
- Modify: `apps/api/src/modules/admin/dto/create-board.dto.ts`
- Modify: `apps/api/src/modules/admin/dto/update-board.dto.ts`
- Modify: related admin/public tests

- [ ] **Step 1: board create/update DTO에 트리 필드를 추가한다**

생성 필드:
- `depth`
- `parentId`
- `slug`
- `name`

수정 필드:
- `name`
- `sortOrder`
- `isActive`
- 정책 필드들

명시적으로 수정 금지:
- `slug`
- `depth`
- `parentId`

- [ ] **Step 2: 트리 정합성 검증을 구현한다**

검증 규칙:
- `depth = 1`이면 `parentId = null`
- `depth = 2`이면 부모 `depth = 1`
- `depth = 3`이면 부모 `depth = 2`
- `depth > 3` 금지
- `(depth, parentId, slug)` unique 충돌 처리

- [ ] **Step 3: 공개 게시판 조회가 하위 노드 목록과 게시글 목록을 함께 판단하게 만든다**

`boards.service.ts`에서:
- `pathSlug`로 게시판 조회
- 하위 노드 존재 여부 계산
- 응답에 `children`, `hasChildren` 포함
- 하위 노드 있으면 `posts`는 빈 배열 또는 비노출 정책에 맞는 값

- [ ] **Step 4: API 테스트를 green으로 만든다**

Run: `pnpm --filter @ddudle/api test -- boards.e2e-spec.ts admin-authz.e2e-spec.ts`
Expected: PASS

Run: `pnpm --filter @ddudle/api typecheck`
Expected: PASS

- [ ] **Step 5: 백엔드 트리 로직을 커밋한다**

```bash
git add apps/api/src apps/api/test
git commit -m "게시판 트리 정합성과 3depth 응답 구조를 구현한다"
```

### Task 4: catch-all 라우트와 path 기반 게시판/상세 페이지로 프런트를 전환

**Files:**
- Create/Modify: `apps/frontend-pc/app/[...boardPath]/page.tsx`
- Create/Modify: `apps/frontend-pc/app/[...boardPath]/posts/[postId]/page.tsx`
- Modify: `apps/frontend-pc/app/boards/[slug]/page.tsx` or remove/replace with redirects/errors
- Modify: `apps/frontend-pc/components/board-list.tsx`
- Modify: `apps/frontend-pc/lib/api.ts`
- Modify: tests in `apps/frontend-pc/tests/*.spec.tsx`

- [ ] **Step 1: 게시판 페이지를 catch-all path 기반으로 바꾼다**

규칙:
- segment 1/2/3 길이 허용
- `pathSlug = boardPath.join('/')`
- API에서 해당 노드 조회

- [ ] **Step 2: 하위 노드 존재 시 하위 목록, 없으면 게시글 목록을 보여준다**

렌더링 규칙:
- `hasChildren === true` → 하위 노드 카드/목록
- `hasChildren === false` → 게시글 목록 + 글쓰기

- [ ] **Step 3: 상세 글도 path 포함 라우트로 바꾼다**

예:
- `/community/posts/101`
- `/community/hobby/posts/101`
- `/community/hobby/photo/posts/101`

현재 전역 `/posts/[postId]` 경로 의존은 제거하거나 최소화한다.

- [ ] **Step 4: 프런트 SSR 테스트를 green으로 만든다**

Run: `pnpm --filter @ddudle/frontend-pc test`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc typecheck`
Expected: PASS

- [ ] **Step 5: 라우트 전환을 커밋한다**

```bash
git add apps/frontend-pc
git commit -m "게시판과 게시글 라우트를 3depth path 구조로 전환한다"
```

Constraint: 기존 1depth URL 별칭은 두지 않는다
Rejected: 기존 `/boards/[slug]`를 계속 유지 | 새 구조와 중복 계약이 생긴다
Confidence: high
Scope-risk: broad
Directive: pathSlug는 URL canonical 값으로 그대로 사용한다
Tested: `pnpm --filter @ddudle/frontend-pc test`
Tested: `pnpm --filter @ddudle/frontend-pc typecheck`

### Task 5: 관리자 트리 CRUD와 slug read-only 정책을 마무리

**Files:**
- Modify: `apps/frontend-pc/components/admin/board-editor-form.tsx`
- Modify: `apps/frontend-pc/components/admin/board-list.tsx`
- Modify: `apps/frontend-pc/app/admin/boards/*.tsx`
- Modify: `apps/frontend-pc/tests/admin-pages.spec.tsx`

- [ ] **Step 1: 관리자 생성 화면을 depth/parent 선택 기반으로 바꾼다**

생성 가능:
- 1depth
- 특정 1depth 아래 2depth
- 특정 2depth 아래 3depth

- [ ] **Step 2: 수정 화면에서 slug를 read-only로 고정한다**

수정 가능:
- `name`
- `sortOrder`
- `isActive`
- 정책

수정 불가:
- `slug`
- `depth`
- `parentId`

- [ ] **Step 3: 관리자 리스트를 트리형으로 표시한다**

요구:
- depth 들여쓰기
- `하위 추가`
- depth 표시
- slug read-only 표시

- [ ] **Step 4: 관리자 테스트를 green으로 만든다**

Run: `pnpm --filter @ddudle/frontend-pc test -- admin-pages.spec.tsx`
Expected: PASS

- [ ] **Step 5: 관리자 트리 운영 UI를 커밋한다**

```bash
git add apps/frontend-pc/components/admin apps/frontend-pc/app/admin apps/frontend-pc/tests/admin-pages.spec.tsx
git commit -m "관리자에서 3depth 게시판 트리를 운영할 수 있게 만든다"
```

### Task 6: 전체 회귀와 smoke 확인

**Files:**
- Verify only

- [ ] **Step 1: 백엔드 전체 회귀를 다시 확인한다**

Run: `pnpm --filter @ddudle/api test`
Expected: PASS

Run: `pnpm --filter @ddudle/api typecheck`
Expected: PASS

- [ ] **Step 2: 프런트 전체 회귀를 다시 확인한다**

Run: `pnpm --filter @ddudle/frontend-pc test`
Expected: PASS

Run: `pnpm --filter @ddudle/frontend-pc build`
Expected: PASS

- [ ] **Step 3: 수동 smoke를 확인한다**

점검 항목:
- 1depth 페이지에 하위 노드 목록 노출
- 2depth 페이지에 하위 노드 목록 노출
- 3depth leaf에서 게시글 목록 노출
- 상세 글 path URL 진입
- 관리자에서 하위 추가 가능

- [ ] **Step 4: 최종 보고를 정리한다**

최종 보고에 포함할 것:
- 변경 파일
- 기존 board의 1depth 이관 규칙
- slug 불변 정책
- 남은 리스크
- 검증 결과
