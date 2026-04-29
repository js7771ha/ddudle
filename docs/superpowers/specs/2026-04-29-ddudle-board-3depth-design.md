# DDudle 게시판 3depth 구조 전환 설계

## 1. 문서 목적

이 문서는 현재 단일 depth 게시판 구조를 `대분류 > 중분류 > 게시판`의 3depth 트리 구조로 전환하기 위한 설계 문서다.

이번 작업의 목적은 다음과 같다.

- 게시판 구조를 최대 3depth까지 표현할 수 있게 한다.
- URL도 게시판 구조를 직접 반영하는 `1depth slug / 2depth slug / 3depth slug` 형태로 바꾼다.
- 기존 게시판을 단일 리스트가 아닌 트리 노드로 관리하게 한다.
- slug는 저장 후 수정할 수 없도록 고정한다.
- 하위 노드가 존재하는 경우, 해당 노드의 글 목록 대신 하위 노드 목록을 우선 노출한다.

## 2. 현재 상태와 문제 정의

현재 `Board` 모델은 1depth 게시판만 전제로 한다.

현재 구조:

- `Board.id`
- `Board.slug`
- `Board.name`
- `Board.isActive`
- `Board.sortOrder`

현재 문제는 다음과 같다.

1. 게시판 계층을 표현할 수 없다.
   - 대분류와 중분류를 따로 둘 수 없다.

2. URL이 게시판 구조를 반영하지 못한다.
   - 현재는 게시판 slug 한 개만으로 게시판을 식별한다.

3. 운영자가 구조적 탐색 대신 단순 게시판 목록만 관리할 수 있다.
   - 대분류 아래 2depth 생성, 중분류 아래 3depth 생성 같은 트리형 운영이 불가능하다.

4. 게시글 노출 규칙이 “노드 구조”를 고려하지 않는다.
   - 상위 분류 노드가 하위 노드를 갖는 경우에도 현재 모델은 이를 구분할 수 없다.

## 3. 목표와 비목표

### 3.1 목표

- `Board`를 트리 노드로 확장해 1/2/3depth 구조를 지원한다.
- URL을 게시판 depth 경로로 표현한다.
- slug는 생성 후 수정할 수 없게 한다.
- 같은 depth / 같은 부모 아래에서는 slug 중복을 허용하지 않는다.
- 하위 노드가 있으면 글 목록 대신 하위 노드 목록을 보여준다.

### 3.2 비목표

- 4depth 이상 구조
- 기존 1depth URL 호환 유지
- slug 변경 기능
- 자동 정책 상속

## 4. 결정 사항

### 4.1 데이터 모델

**단일 `Board` 테이블에 `depth + parentId + pathSlug`를 추가하는 구조**를 선택한다.

이 구조의 장점:

- CRUD, 권한, 광고, 정렬, 활성화 정책을 한 모델에 통일할 수 있다.
- 관리자 운영 흐름을 한 종류의 노드 관리로 유지할 수 있다.
- URL 계산을 위해 부모 체인을 매번 조합하지 않고 `pathSlug`를 바로 사용할 수 있다.

### 4.2 URL 구조

**기존 1depth URL 호환은 버리고, 새 3depth URL만 사용**한다.

즉 URL은 다음처럼 간다.

- 1depth: `/{level1Slug}`
- 2depth: `/{level1Slug}/{level2Slug}`
- 3depth: `/{level1Slug}/{level2Slug}/{level3Slug}`

게시글 상세는 게시판 path를 포함하는 형태를 사용한다.

- `/{level1Slug}/posts/{postId}`
- `/{level1Slug}/{level2Slug}/posts/{postId}`
- `/{level1Slug}/{level2Slug}/{level3Slug}/posts/{postId}`

### 4.3 게시글 노출 규칙

각 노드는 자체 게시글을 가질 수 있다.

하지만 노출 규칙은 다음과 같이 고정한다.

- 하위 노드가 없으면: 자신의 게시글 목록 노출
- 하위 노드가 있으면: 자신의 게시글 목록은 직접 노출하지 않고, 하위 노드 목록을 우선 노출

즉 “글을 가질 수 있는 것”과 “그 글을 지금 화면에 노출하는 것”은 분리한다.

### 4.4 정책 방식

각 노드는 **독립 정책**을 가진다.

- 광고 정책
- 읽기/쓰기 정책
- 정체성 정책

자동 상속은 도입하지 않는다.

이유:

- 상속 규칙이 들어오면 운영 복잡성이 커진다.
- 부모 정책 변경 시 자식 노드까지 함께 바뀌는지 여부가 운영 혼란을 만든다.

### 4.5 slug 정책

- slug는 생성 후 수정 불가
- 같은 depth, 같은 parent 아래에서는 slug 중복 불가
- path 전체 기준으로도 `pathSlug`는 unique

slug를 불변으로 두는 이유:

- pathSlug 정합성을 단순하게 유지할 수 있다.
- 위치 재계산과 하위 노드 전파 비용을 피할 수 있다.

## 5. 데이터 모델 설계

### 5.1 `Board` 필드 확장

기존 `Board`에 다음 필드를 추가한다.

- `depth`
- `parentId`
- `pathSlug`

권장 구조:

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

### 5.2 depth 정합성 규칙

저장 시 다음 규칙을 검증해야 한다.

- `depth = 1`이면 `parentId = null`
- `depth = 2`이면 부모는 반드시 `depth = 1`
- `depth = 3`이면 부모는 반드시 `depth = 2`
- `depth > 3` 허용 안 함

즉 단순 unique만 아니라 **트리 정합성 validation**도 필요하다.

## 6. `pathSlug` 규칙

`pathSlug`는 URL과 동일한 경로 문자열이다.

예:

- 1depth: `community`
- 2depth: `community/hobby`
- 3depth: `community/hobby/photo`

생성 규칙:

- 1depth: `slug`
- 2depth: `${parent.pathSlug}/${slug}`
- 3depth: `${parent.pathSlug}/${slug}`

slug 불변이므로 `pathSlug`도 구조적으로 안정적이다.

## 7. 게시글/화면 동작 규칙

### 7.1 하위 노드가 없는 경우

해당 노드는 일반 게시판처럼 동작한다.

- 게시글 목록 노출
- 글쓰기 버튼 노출
- 정렬/광고/권한 정책 적용

### 7.2 하위 노드가 있는 경우

해당 노드는 분류 노드처럼 동작한다.

- 하위 노드 카드/목록 노출
- 자신의 게시글 목록은 직접 노출하지 않음
- 필요하면 요약 설명만 보여줄 수 있음

예:

- `/community`
  - 하위 `hobby`, `news`, `qna`가 있으면 하위 노드 목록 노출
- `/community/hobby`
  - 하위 `photo`, `game`, `camping`이 있으면 하위 노드 목록 노출
- `/community/hobby/photo`
  - 하위 없음 → 게시글 목록 노출

## 8. 라우팅 설계

### 8.1 게시판 페이지

추천은 catch-all 라우트다.

예:

```text
app/[...boardPath]/page.tsx
```

이 라우트에서:

- segment 길이 1/2/3 판별
- `pathSlug` 조합
- 해당 `Board` 조회
- 하위 노드 존재 여부 조회
- 하위 노드 존재 시 하위 노드 목록 렌더링
- 없으면 게시글 목록 렌더링

### 8.2 게시글 상세 페이지

게시글 상세도 게시판 path를 포함한다.

예:

- `/{level1}/posts/{postId}`
- `/{level1}/{level2}/posts/{postId}`
- `/{level1}/{level2}/{level3}/posts/{postId}`

이 구조의 장점:

- 게시글 소속 문맥이 URL에 드러난다
- breadcrumb와 이동 흐름이 자연스럽다
- 3depth 게시판 구조와 일관된다

## 9. 관리자 운영 방식

관리자는 `Board`를 단순 게시판이 아니라 트리 노드로 관리한다.

### 9.1 생성 흐름

- 1depth 생성
- 특정 1depth 아래 2depth 생성
- 특정 2depth 아래 3depth 생성

### 9.2 수정 흐름

수정 가능:

- `name`
- `sortOrder`
- `isActive`
- 정책 필드들

수정 불가:

- `slug`
- `depth`
- `parentId` (기본적으로 불가)

즉 노드 위치는 생성 시 확정된다.

### 9.3 리스트 UI

운영 콘솔에서는 트리형 목록을 권장한다.

- depth별 들여쓰기
- 현재 depth 표시
- 상위/하위 관계가 한눈에 보이게
- `하위 추가` 액션 제공
- slug는 read-only 표시

## 10. 마이그레이션 전략

기존 게시판 데이터는 다음 기준으로 이관한다.

- 기존 모든 `Board`는 `depth = 1`
- `parentId = null`
- `pathSlug = slug`

즉 기존 데이터는 그대로 “최상위 게시판”이 된다.

장점:

- 기존 게시글은 기존 `boardId`를 유지한 채 그대로 남을 수 있다
- 기존 게시판을 이후 관리자가 2depth/3depth 구조로 새로 확장해 갈 수 있다

기존 URL 호환은 유지하지 않는다.

## 11. 테스트 전략

### 11.1 DB / API 테스트

- 1depth/2depth/3depth 생성 가능
- 잘못된 parent-depth 조합 차단
- `(depth, parentId, slug)` unique 검증
- `pathSlug` unique 검증
- slug 수정 차단

### 11.2 프런트 SSR / 라우트 테스트

- `/{level1}` 렌더링
- `/{level1}/{level2}` 렌더링
- `/{level1}/{level2}/{level3}` 렌더링
- 하위 노드가 있으면 하위 노드 목록 우선
- 하위 노드가 없으면 게시글 목록 노출
- 게시글 상세 path 포함 URL 렌더링

### 11.3 관리자 테스트

- 1depth/2depth/3depth 생성
- slug read-only 처리
- 트리 리스트 렌더링
- `하위 추가` 액션 동작

## 12. 접근안 비교

### 접근안 A. 단일 `Board` + `depth` + `parentId`

장점:

- 구조 단순
- 단일 테이블 유지

단점:

- 라우팅마다 부모를 타고 경로를 조합해야 한다

### 접근안 B. 단일 `Board` + `depth` + `parentId` + `pathSlug`

장점:

- URL 매칭이 단순
- 관리자와 프런트가 같은 경로 개념을 공유할 수 있다
- slug 불변 규칙과 잘 맞는다

단점:

- 경로 중복 저장이 생긴다

### 접근안 C. depth별 별도 테이블 분리

장점:

- 의미는 가장 명확하다

단점:

- CRUD/권한/광고/검색/라우팅이 3벌로 갈라져 과도하게 복잡해진다

### 권장안

**접근안 B**를 선택한다.

이유:

- slug 불변 정책 덕분에 `pathSlug`를 안정적으로 유지할 수 있다
- 단일 테이블의 장점과 라우팅 단순화를 동시에 얻을 수 있다

## 13. 권장안 요약

최종 권장안은 다음과 같다.

- `Board`를 트리 노드로 확장한다
- `depth`, `parentId`, `pathSlug`를 추가한다
- URL은 `1depth / 2depth / 3depth` slug 경로만 사용한다
- 게시글 상세도 게시판 path를 포함한다
- 하위 노드가 있으면 하위 노드 목록을 우선 노출한다
- 각 노드는 독립 정책을 가진다
- slug는 생성 후 수정 불가다
- `(depth, parentId, slug)`와 `pathSlug`를 모두 unique로 관리한다

이 설계는 현재 구조를 가장 덜 깨뜨리면서도, 3depth 게시판 모델과 라우팅을 가장 일관되게 도입할 수 있는 방법이다.
