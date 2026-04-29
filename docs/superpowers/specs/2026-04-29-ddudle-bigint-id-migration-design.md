# DDudle 전 테이블 bigint auto increment ID 전환 설계

## 1. 문서 목적

이 문서는 현재 문자열 기반 `cuid()` ID를 사용하는 전체 데이터 모델을 `BigInt @id @default(autoincrement())` 기반으로 전환하기 위한 설계 문서다.

이번 작업의 목적은 다음과 같다.

- 전 테이블의 기본 키와 외래 키를 bigint auto increment로 통일한다.
- API 응답의 `id`도 문자열이 아니라 숫자 형태로 제공한다.
- 로컬/개발 데이터는 보존하지 않고 재생성 전략으로 단순하게 전환한다.
- 테스트, 시드, Prisma 스키마, API 직렬화, 프런트 타입을 새 숫자 ID 기준으로 맞춘다.

## 2. 현재 상태와 문제 정의

현재 Prisma 스키마는 핵심 도메인과 운영 테이블 대부분이 다음 형태를 사용한다.

- `id String @id @default(cuid())`
- 관련 FK도 전부 `String`

이 구조는 개발 편의성은 있지만, 이번 요구와는 맞지 않는다.

현재 문제는 다음과 같다.

1. 모든 도메인에서 문자열 ID를 가정하고 있다.
   - `User`, `Board`, `Post`, `Comment`, `Report`, `ModerationAction`, `AdSlot` 등 전부 문자열
   - API 응답, 프런트 타입, 테스트 fixture도 문자열 전제로 작성돼 있다.

2. bigint 전환은 부분적으로 하면 오히려 더 복잡해진다.
   - 몇 개 테이블만 숫자로 바꾸면 조인, FK, 직렬화, 프런트 타입이 섞인다.
   - 운영 테이블만 문자열로 남아도 계속 변환 계층이 필요해진다.

3. `bigint`는 Node/JSON 경계에서 바로 직렬화되지 않는다.
   - Prisma에서 받은 `bigint`를 그대로 `return`하면 JSON 직렬화에서 깨진다.
   - 따라서 API 응답 직전에 `BigInt -> number` 변환 원칙을 명확히 잡아야 한다.

## 3. 목표와 비목표

### 3.1 목표

- 모든 PK/FK를 `BigInt`로 통일한다.
- API 응답의 `id`, `boardId`, `postId`, `userId` 등을 숫자 타입으로 통일한다.
- 테스트 fixture와 seed를 숫자 ID 기준으로 전환한다.
- 다형 참조 필드도 숫자 ID를 저장하도록 맞춘다.

### 3.2 비목표

- 기존 로컬/개발 데이터 보존
- 운영 데이터 이관 스크립트
- 문자열 ID와 숫자 ID를 동시에 지원하는 과도기 호환 레이어
- 모바일/PC 기능 추가

## 4. 결정 사항

### 4.1 전환 방식

**완전 전환**을 선택한다.

- 모든 ID 필드를 `BigInt`로 바꾼다.
- 핵심 도메인만 부분 전환하지 않는다.
- DB 내부는 bigint, API 외부는 number로 통일한다.

선택 이유:

- 부분 전환은 타입 체계를 오히려 더 지저분하게 만든다.
- 현재는 로컬/개발 데이터 초기화가 허용되므로 가장 깔끔한 구조로 갈 수 있다.

### 4.2 데이터 이관 방식

**데이터 보존 없이 재생성 전략**을 선택한다.

- 스키마 변경 후 로컬 DB는 reset/reseed 한다.
- 기존 문자열 ID를 bigint로 매핑하는 중간 이행 코드는 만들지 않는다.

선택 이유:

- 로컬 데이터 보존 조건이 없으므로 복잡한 FK 매핑을 만들 필요가 없다.
- migration과 테스트가 훨씬 단순해진다.

### 4.3 API 응답 타입

**API 응답도 숫자 형태로 통일**한다.

- DB/Prisma 내부: `bigint`
- API 응답/요청: `number`
- 프런트 타입: `number`

선택 이유:

- 사용자 요구가 `id 그대로의 숫자 형태`를 원한다.
- 프런트에서는 숫자 타입이 문자열보다 더 자연스럽다.

주의:

- `bigint`는 JSON 직렬화가 안 되므로, 서버 응답 전에 반드시 `number`로 변환해야 한다.
- 이 설계는 `Number.MAX_SAFE_INTEGER` 범위를 넘지 않는 전제를 둔다.
- 현재 로컬/개발 환경과 서비스 규모에서는 충분히 현실적인 가정이다.

## 5. 대상 테이블

다음 테이블을 전부 bigint PK/FK 기준으로 바꾼다.

- `User`
- `UserSession`
- `EmailVerificationToken`
- `UserProfile`
- `Role`
- `Permission`
- `UserRole`
- `RolePermission`
- `Board`
- `BoardPolicy`
- `Post`
- `Comment`
- `Report`
- `ModerationAction`
- `AdSlot`

### 5.1 조인 테이블

조인 테이블도 예외 없이 bigint FK로 간다.

- `UserRole.userId`, `UserRole.roleId`
- `RolePermission.roleId`, `RolePermission.permissionId`

복합키 구조 자체는 유지할 수 있다.

## 6. 다형 참조 처리

다음 필드는 다형 참조다.

- `Report.targetId`
- `ModerationAction.targetId`

이 둘은 다음 방식으로 처리한다.

- 타입은 `BigInt`로 전환
- FK 제약은 걸지 않음
- 실제 참조 대상은 `targetType`으로 구분

즉 “숫자 ID를 저장하는 다형 참조”로 유지한다.

이 설계는 현재 구조를 가장 적게 흔들면서도 숫자 ID 체계로 맞출 수 있는 현실적인 선택이다.

## 7. Prisma 스키마 설계

### 7.1 기본 규칙

기존:

```prisma
id String @id @default(cuid())
```

변경 후:

```prisma
id BigInt @id @default(autoincrement())
```

FK도 같은 방식으로 바꾼다.

예:

```prisma
userId BigInt
user   User @relation(fields: [userId], references: [id], onDelete: Cascade)
```

### 7.2 API 직렬화 helper 필요

Prisma 모델 타입이 `bigint`가 되면 서비스 계층 직렬화 함수는 전부 다음 책임을 가져야 한다.

- `bigint -> number`
- 중첩 객체 안의 ID도 함께 변환

예:

```ts
function toNumberId(value: bigint): number {
  return Number(value);
}
```

그리고 모든 serializer에서 이 변환을 거친 뒤 응답 객체를 만든다.

## 8. 백엔드 영향 범위

다음 종류의 코드가 전부 영향 받는다.

### 8.1 서비스 / 직렬화

- `users.service.ts`
- `auth.service.ts`
- `boards.service.ts`
- `posts.service.ts`
- `comments.service.ts`
- `reports.service.ts`
- `moderation.service.ts`
- `admin/*`

영향:

- `id: string` 전제 제거
- serializer에서 `bigint -> number`
- DTO와 응답 타입을 숫자 기준으로 정리

### 8.2 raw SQL / query result typing

특히 주의할 곳:

- `uploads.service.ts`

현재 raw query result가 `Array<{ id: string }>` 형태인 부분이 보인다.

이런 곳은 모두 `number` 또는 `bigint` 기준으로 재정의해야 한다.

### 8.3 인증 / 세션

- `UserSession.id`
- `EmailVerificationToken.id`

세션과 토큰의 외부 식별은 주로 `tokenHash` 기반이므로 영향은 제한적이지만,
내부 타입은 모두 bigint로 맞춰야 한다.

## 9. 프런트 영향 범위

프런트는 API 응답의 ID가 숫자로 바뀌므로 다음 범위가 영향 받는다.

- `packages/shared-types`
- `packages/shared-auth`
- `packages/shared-api`
- `apps/frontend-pc/*`
- `apps/frontend-mobile/*`

중요한 경계:

- route params는 여전히 문자열
- API 응답 모델의 ID는 숫자

예:

- URL: `/posts/123`
- `params.postId`: `"123"`
- API 응답 `post.id`: `123`

즉 라우트 경계와 데이터 모델 경계를 의도적으로 분리한다.

## 10. 테스트 전략

### 10.1 Prisma / API e2e

- 모든 핵심 엔드포인트가 숫자 ID를 응답하는지 검증
- 조인/FK가 bigint 기준으로 정상 동작하는지 검증
- `Report.targetId`, `ModerationAction.targetId`가 숫자 기준으로 저장/조회되는지 검증

### 10.2 프런트 SSR / unit

- 게시판/게시글/관리자 페이지가 숫자 ID 응답을 받아 정상 렌더링되는지 검증
- 기존 `"post-1"`, `"user-1"` 같은 fixture를 숫자 fixture로 교체
- route param 문자열과 API number ID가 섞여도 동작하는지 검증

### 10.3 seed / reset

- `prisma migrate reset` 후 seed가 정상 동작하는지 검증
- 관리자 계정, 기본 게시판, 권한 세트가 정상 생성되는지 검증

## 11. 마이그레이션 전략

이번 변경은 **재생성 전략**으로 진행한다.

권장 순서:

1. Prisma 스키마의 모든 PK/FK를 `BigInt`로 변경
2. 로컬 DB reset
3. seed 재작성 및 실행
4. API serializer/DTO 수정
5. 프런트 타입/fixture 수정
6. 테스트 전체 갱신

이 순서를 택하는 이유:

- 기존 데이터를 보존하지 않으므로 FK 매핑 테이블이 필요 없다.
- DB 구조를 먼저 확정해야 API와 프런트가 안정적으로 따라올 수 있다.

## 12. 접근안 비교

### 접근안 A. 완전 bigint 전환 + API number 응답

장점:

- 구조가 가장 일관적
- 장기 유지보수에 유리
- 현재 요구에 가장 정직하게 부합

단점:

- 전 범위 수정이 필요하다
- serializer를 반드시 정리해야 한다

### 접근안 B. 핵심 도메인만 bigint 전환

장점:

- 초기 수정량이 줄어든다

단점:

- 타입 체계가 두 갈래로 갈라진다
- 운영 테이블과 도메인 테이블 사이에서 변환이 계속 남는다

### 접근안 C. DB는 bigint, API는 문자열 유지

장점:

- 프런트 충격이 줄어든다

단점:

- 내부/외부 타입 의미가 달라진다
- 사용자 요구와 맞지 않는다

### 권장안

**접근안 A**를 선택한다.

이유:

- 데이터 초기화가 허용되므로 지금이 가장 깨끗하게 구조를 바로잡을 시점이다.
- 문자열 호환 레이어를 남기지 않는 편이 이후 코드 품질에 유리하다.

## 13. 구현 시 주의사항

1. `bigint`를 직접 JSON으로 내보내지 않는다.
2. serializer 없이 Prisma 객체를 곧바로 응답하지 않는다.
3. 문자열 fixture를 일부만 바꾸지 않는다.
4. route param 문자열과 API number ID를 혼동하지 않는다.
5. 다형 참조는 FK 제약이 없다는 점을 테스트로 보완한다.

## 14. 권장안 요약

최종 권장안은 다음과 같다.

- 모든 테이블의 PK/FK를 `BigInt @default(autoincrement())`로 바꾼다.
- 로컬 데이터는 초기화하고 새 구조로 다시 올린다.
- API 응답의 ID는 숫자 형태로 제공한다.
- 서버는 응답 직전에 `bigint -> number` 직렬화를 수행한다.
- 다형 참조 필드도 숫자 ID로 전환한다.
- 프런트와 테스트도 전부 숫자 ID 기준으로 통일한다.

이 설계는 현재 요구를 가장 직접적으로 충족하면서, 이후 타입 체계를 가장 단순하게 유지할 수 있다.
