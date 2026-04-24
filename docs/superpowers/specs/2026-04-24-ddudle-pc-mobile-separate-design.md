# DDudle PC / Mobile 완전 분리 아키텍처 설계

## 1. 문서 목적

이 문서는 현재 단일 반응형 프런트엔드(`apps/web`)를 다음 목표에 맞게 재구성하기 위한 설계 문서다.

- PC / Mobile 프런트를 코드, 도메인, 빌드, 배포 단위로 완전히 분리한다.
- API 서버는 그대로 공통 사용한다.
- 현재 서비스의 브랜드, 스타일, 색상, 테마, 정보 구조의 정체성은 유지한다.
- 운영 리스크를 통제하면서 점진적으로 전환 가능한 구조를 채택한다.
- 유지보수 가능한 공유 경계와 앱 경계를 명확히 정의한다.

추가 요구사항:

- 설계 문서, 주석, 내부 설명성 산출물은 한글로 작성한다.

## 2. 현재 상태와 문제 정의

현재 저장소는 다음 구조를 갖고 있다.

- `apps/api`: 백엔드 API
- `apps/web`: 단일 Next.js App Router 기반 프런트엔드

현재 프런트엔드는 하나의 반응형 앱에서 데스크톱과 모바일 레이아웃을 함께 처리하고 있다. 최근 작업으로 데스크톱 고정 폭 레이아웃과 모바일 단일 컬럼 흐름을 강화했지만, 다음 한계가 남아 있다.

- 데스크톱과 모바일이 여전히 하나의 앱 수명주기 안에 묶여 있다.
- 도메인, 빌드, 환경변수, 배포가 분리되지 않았다.
- 광고 배치, 성능 전략, SEO 정책을 기기별로 강하게 분기하기 어렵다.
- 장기적으로는 화면 로직과 운영 정책이 한 코드베이스에 과도하게 섞일 가능성이 높다.

이번 리팩터링은 “반응형 개선”이 아니라 “프런트엔드 이중화 + 공통 코어 추출” 작업으로 본다.

## 3. 목표와 비목표

### 3.1 목표

- `www.example.com`은 PC 앱만 서비스한다.
- `m.example.com`은 Mobile 앱만 서비스한다.
- 두 앱은 독립 빌드, 독립 배포, 독립 환경변수를 가진다.
- 두 앱은 동일 API 서버를 사용한다.
- 공개 페이지는 검색엔진 친화적으로 SSR/ISR 중심으로 제공한다.
- 로그인 이후 화면도 두 앱에 모두 제공한다.
- 관리자 화면도 PC/Mobile 양쪽 앱에 모두 존재한다.
- 세션은 두 도메인 간에 일관되게 유지된다.
- 스타일, 브랜드, 색상, 톤앤매너는 현재 서비스와 연속성을 유지한다.

### 3.2 비목표

- API 스펙 전면 개편
- 브랜드 리뉴얼
- URL 체계 전면 변경
- PC와 Mobile의 페이지 구현을 하나의 컴포넌트 트리로 재통합
- 모바일을 축소판 앱으로 만드는 것

## 4. 권장 전환 전략

권장 전략은 **모노레포 내 이중 앱 + 제한적 공통 패키지 + 점진적 전환**이다.

이 전략을 선택한 이유는 다음과 같다.

- 완전 독립 저장소 전략은 코드 중복과 계약 드리프트 위험이 너무 크다.
- 기존 단일 앱 내부 분기 전략은 “완전 분리” 목표를 만족하지 못한다.
- 모노레포 내 독립 앱 전략은 다음 두 요구를 동시에 만족한다.
  - 앱, 도메인, 빌드, 배포의 완전 분리
  - 타입, 인증, API, 추적 규약의 안정적 공유

최종 상태는 완전 분리지만, 전환은 점진적으로 진행한다.

1. 기존 `apps/web`에서 PC 앱 기준 로직을 분리해 `apps/frontend-pc`를 신설한다.
2. 모바일 전용 UI/성능 기준으로 `apps/frontend-mobile`을 신설한다.
3. 공통 로직을 `packages/shared-*`로 추출한다.
4. 엣지 리다이렉트와 도메인 운영을 도입한다.
5. 안정화 후 기존 `apps/web`를 제거한다.

## 5. 최종 프로젝트 구조

```text
apps/
  api/
  frontend-pc/
    app/
      (public)/
        home/page.tsx
        board/[id]/page.tsx
        post/[id]/page.tsx
      (member)/
        mypage/page.tsx
        write/[boardSlug]/page.tsx
      admin/
        page.tsx
      layout.tsx
      middleware.ts
    components/
      layout/
      board/
      post/
      ads/
      forms/
    lib/
      server/
      client/
      seo/
    public/
    next.config.mjs
    package.json
    .env
  frontend-mobile/
    app/
      (public)/
        home/page.tsx
        board/[id]/page.tsx
        post/[id]/page.tsx
      (member)/
        mypage/page.tsx
        write/[boardSlug]/page.tsx
      admin/
        page.tsx
      layout.tsx
      middleware.ts
    components/
      layout/
      board/
      post/
      ads/
      forms/
    lib/
      server/
      client/
      seo/
    public/
    next.config.mjs
    package.json
    .env

packages/
  shared-api/
  shared-auth/
  shared-config/
  shared-theme/
  shared-tracking/
  shared-types/

infra/
  nginx/
  cdn/
  deploy/
```

## 6. 공유 경계 원칙

이번 설계에서 가장 중요한 원칙은 다음 한 줄이다.

**“화면은 분리하고, 비주얼 없는 핵심 로직만 공유한다.”**

### 6.1 공유하는 것

- API 타입 정의
- 인증/세션 유틸
- 도메인 및 환경 설정
- API 클라이언트
- 트래킹 이벤트 스키마
- 디자인 토큰(색상, 타이포 기본값, 브랜딩 상수)

### 6.2 공유하지 않는 것

- 페이지 컴포넌트
- PC/Mobile 전용 레이아웃
- 광고 위치 컴포넌트
- 내비게이션 구조 컴포넌트
- 카드, 리스트, 상세 등 실제 화면 UI 구현

### 6.3 공유 깊이

공유 수준은 “균형 공유” 기준으로 잡는다.

- 타입, API 클라이언트, 인증 유틸, 공통 도메인 로직, 비주얼 없는 헬퍼는 공유
- 화면 계층은 앱별 소유

이 원칙을 깨기 시작하면 다시 단일 반응형 앱으로 되돌아갈 위험이 커진다.

## 7. 도메인 구조와 리다이렉트 전략

### 7.1 도메인 역할

- PC: `https://www.example.com`
- Mobile: `https://m.example.com`

동일한 의미의 라우트를 유지한다.

- PC
  - `/home`
  - `/board/:id`
  - `/post/:id`
- Mobile
  - `/home`
  - `/board/:id`
  - `/post/:id`

즉, 앱은 다르지만 URL 의미 체계는 동일하게 유지한다.

### 7.2 리다이렉트 우선순위

리다이렉트의 1차 책임은 앱이 아니라 **엣지 계층**에 둔다.

권장 위치:

- CDN Worker
- 또는 Nginx reverse proxy

앱 내부 `middleware.ts`는 보조 안전망으로만 사용한다.

### 7.3 판정 규칙

기본 규칙:

- 모바일 UA면 `www -> m`
- 비모바일 UA면 `m -> www`

예외 규칙:

- 사용자가 “PC 보기 / 모바일 보기”를 선택했다면 UA보다 `site_preference` 쿠키를 우선한다.

권장 상태 코드:

- 일반 전환은 `302` 또는 `307`
- 영구 이동(`301`)은 초기에는 사용하지 않는다.

이유:

- 사용자 환경, 태블릿, 강제 전환 설정, 운영 실험이 바뀔 수 있기 때문이다.

### 7.4 강제 전환 버튼

- PC 앱: `모바일 보기`
- Mobile 앱: `PC 보기`

동작:

1. `site_preference=mobile|desktop` 쿠키 설정
2. 현재 경로와 쿼리를 유지한 채 상대 도메인으로 이동

예:

- `https://www.example.com/post/123?from=home`
- `https://m.example.com/post/123?from=home`

## 8. 인증 및 세션 전략

### 8.1 비교 대상

#### 옵션 A. 최상위 도메인 쿠키(`.example.com`)

장점:

- `www`와 `m`에서 동일 세션 공유 가능
- `HttpOnly` 쿠키 사용 가능
- SSR에서 인증 상태를 즉시 판별 가능
- 로그아웃, 세션 만료, 권한 변경이 일관되게 반영됨
- 보안 측면에서 `localStorage`보다 안전하다

단점:

- API와 프런트가 쿠키 정책을 함께 맞춰야 한다
- 쿠키 도메인/보안 속성 설정이 잘못되면 로그인 이슈가 생긴다

#### 옵션 B. JWT + `localStorage`

장점:

- 단순한 API 토큰 전달 구조를 만들기 쉽다
- 프런트만 제어 가능한 상황에서는 우회책이 될 수 있다

단점:

- XSS 노출 위험이 더 크다
- SSR에서 인증 상태를 안정적으로 판별하기 어렵다
- 토큰 갱신/만료/로그아웃 동기화가 복잡하다
- PC/Mobile 간 로그인 상태 일관성이 약해진다

### 8.2 권장 선택

기본 선택은 **`.example.com` 범위의 `HttpOnly` 세션 쿠키**다.

권장 속성:

- `Domain=.example.com`
- `Path=/`
- `HttpOnly`
- `Secure`
- `SameSite=Lax`

이 선택의 이유:

- 두 프런트가 서로 다른 앱이어도 인증 원천은 하나여야 한다.
- 공개 페이지 SSR과 회원 페이지 SSR 모두에서 인증 상태를 서버가 읽을 수 있어야 한다.
- 보안과 운영 단순성을 동시에 만족해야 한다.

### 8.3 쿠키 구분

- `auth_session`: API 발급, `.example.com`, `HttpOnly`
- `site_preference`: 프런트/엣지 분기용, `.example.com`, JS 접근 허용
- `tracking_consent`: 광고/분석 동의 상태 저장용

## 9. 렌더링 전략

### 9.1 프레임워크 선택

권장 스택은 **Next.js App Router**다.

이유:

- SSR/ISR/metadata/SEO 제어가 자연스럽다
- `middleware.ts`를 통한 보조 분기가 가능하다
- 서버 컴포넌트 기반으로 모바일 번들 최소화에 유리하다
- 현재 저장소가 이미 Next.js 기반이라 전환 비용이 낮다

### 9.2 페이지 성격별 전략

#### 공개 페이지

- 대상:
  - `/home`
  - `/board/:id`
  - `/post/:id`
- 전략:
  - SSR 또는 ISR 중심

이유:

- SEO 대응
- 초기 응답 품질 확보
- canonical/alternate 서버 주입
- 공유 쿠키 기반 SSR 인증 판별 보조 가능

#### 로그인 이후 페이지

- 대상:
  - `/mypage`
  - `/write/:boardSlug`
  - 관리자 화면
- 전략:
  - 서버 셸 + 클라이언트 상호작용 강화

이유:

- 사용자 상호작용이 많다
- 권한과 상태 기반 분기가 많다
- 그래도 서버 셸을 유지하면 인증 상태와 초기 데이터 로딩이 안정적이다

## 10. SEO 전략

### 10.1 canonical 정책

검색엔진 기준 원본 URL은 **PC URL**로 둔다.

예:

- PC 게시글: `https://www.example.com/post/123`
- Mobile 게시글: `https://m.example.com/post/123`
- canonical: `https://www.example.com/post/123`

### 10.2 alternate 정책

- PC 페이지에는 모바일 alternate를 연결한다.
- Mobile 페이지에는 PC alternate를 연결한다.

### 10.3 중복 콘텐츠 방지

- 공개 페이지 전부에서 canonical/alternate를 일관되게 출력한다.
- 강제 전환 쿠키가 있더라도 canonical 기준은 바꾸지 않는다.
- 사이트맵은 기본적으로 PC 기준으로 구성하고, 필요 시 mobile alternate 정보를 포함한다.

### 10.4 기대 효과

- 중복 인덱싱 위험 감소
- 동일 콘텐츠의 대표 URL 일관화
- 모바일 도메인 운영 시 검색엔진 혼란 완화

## 11. 광고 설계

### 11.1 원칙

- 광고 정책은 공유
- 광고 배치는 앱별 분리

### 11.2 공유 대상

- 광고 슬롯 식별자
- 페이지 유형별 허용 위치 정책
- 실험 플래그

예:

- `packages/shared-config/src/ads.ts`

### 11.3 PC 광고 배치 방향

- 홈 상단 리더보드
- 우측 레일 직사각형
- 게시글 본문 중간 슬롯

### 11.4 Mobile 광고 배치 방향

- 리스트 중간 인피드 슬롯
- 게시글 상단/하단 단일 슬롯
- 모바일 CLS를 악화시키는 배치는 보수적으로 적용

### 11.5 광고 SDK 관리

- 광고 SDK는 앱별로 로드한다.
- 이유는 PC와 Mobile의 광고 구성과 슬롯 수명주기가 다르기 때문이다.

## 12. 트래킹 설계

### 12.1 원칙

- 이벤트 스키마는 통합
- 플랫폼 차원만 분리

### 12.2 공통 이벤트 예시

- `page_view`
- `board_view`
- `post_view`
- `login_success`
- `comment_submit`
- `switch_site_preference`

### 12.3 공통 파라미터

- `app_platform: 'pc' | 'mobile'`
- `site_domain: 'www' | 'm'`
- `board_id`
- `post_id`
- `member_status`

### 12.4 권장 운영

- GA 속성은 통합 가능
- 이벤트 래퍼와 데이터 레이어 스키마는 공유 패키지에서 관리
- 실제 스크립트 삽입은 앱별로 관리

이 방식이면 분석 대시보드는 하나를 유지하면서도 PC/Mobile 비교가 가능하다.

## 13. 스타일과 테마 유지 전략

사용자 요구에 따라 현재 스타일과 테마는 유지한다.

유지 대상:

- 브랜드명과 제품 톤
- 핵심 색상 체계
- 기본 타이포그래피 감성
- 커뮤니티 UI의 정보 구조적 성격

분리 대상:

- 레이아웃 밀도
- 광고 위치
- 터치 상호작용 단위
- 내비게이션 흐름

즉, “같은 서비스처럼 보이되, 기기별로 최적화된 두 앱”을 목표로 한다.

## 14. PC / Mobile UX 원칙

### 14.1 PC

- 정보 밀도 우선
- 비교적 많은 정보가 한 화면에 들어와도 됨
- 우측 보조 레일 활용 가능
- 관리자/운영 도구 접근성을 유지

### 14.2 Mobile

- 성능 최적화 우선
- 초기 번들 최소화
- 터치 정확도와 스크롤 안정성 우선
- 한 손 조작과 작은 뷰포트를 고려한 레이아웃

## 15. 예시 코드 구조

### 15.1 공통 API 클라이언트

```ts
export type ApiClientOptions = {
  baseUrl: string;
  cookieHeader?: string;
  headers?: Record<string, string>;
};

export function createApiClient(options: ApiClientOptions) {
  const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(`${options.baseUrl}${path}`, {
      ...init,
      headers: {
        'content-type': 'application/json',
        ...(options.cookieHeader ? { cookie: options.cookieHeader } : {}),
        ...(options.headers ?? {}),
        ...(init?.headers ?? {}),
      },
      cache: init?.cache ?? 'no-store',
    });

    if (!response.ok) {
      throw new Error(`API 요청 실패: ${path} (${response.status})`);
    }

    return response.json() as Promise<T>;
  };

  return {
    get: <T>(path: string, init?: RequestInit) => request<T>(path, { ...init, method: 'GET' }),
    post: <T>(path: string, body?: unknown, init?: RequestInit) =>
      request<T>(path, {
        ...init,
        method: 'POST',
        body: body ? JSON.stringify(body) : undefined,
      }),
  };
}
```

### 15.2 PC 홈 페이지 예시

```tsx
import { readServerCookieHeader } from '../lib/server/cookies';
import { createBoardApi } from '@repo/shared-api/board';
import { PcHomeShell } from '../../components/layout/pc-home-shell';

export default async function PcHomePage() {
  const boardApi = createBoardApi(process.env.API_BASE_URL!, await readServerCookieHeader());
  const boards = await boardApi.getBoards();

  return <PcHomeShell boards={boards.items} />;
}
```

### 15.3 Mobile 홈 페이지 예시

```tsx
import { readServerCookieHeader } from '../lib/server/cookies';
import { createBoardApi } from '@repo/shared-api/board';
import { MobileHomeScreen } from '../../components/layout/mobile-home-screen';

export default async function MobileHomePage() {
  const boardApi = createBoardApi(process.env.API_BASE_URL!, await readServerCookieHeader());
  const boards = await boardApi.getBoards();

  return <MobileHomeScreen boards={boards.items} />;
}
```

### 15.4 강제 전환 버튼 예시

```tsx
'use client';

import { SITE_DOMAINS } from '@repo/shared-config/domains';

export function SwitchToMobileButton() {
  const handleClick = () => {
    document.cookie = [
      'site_preference=mobile',
      'Domain=.example.com',
      'Path=/',
      'Max-Age=2592000',
      'Secure',
      'SameSite=Lax',
    ].join('; ');

    window.location.href = `${SITE_DOMAINS.mobile}${window.location.pathname}${window.location.search}`;
  };

  return <button onClick={handleClick}>모바일 보기</button>;
}
```

## 16. 배포 구조

### 16.1 배포 단위

- `frontend-pc`: 독립 CI/CD
- `frontend-mobile`: 독립 CI/CD
- `api`: 기존과 별도 배포

### 16.2 환경변수

`apps/frontend-pc/.env`

```env
APP_PLATFORM=pc
APP_DOMAIN=https://www.example.com
API_BASE_URL=https://api.example.com
GA_MEASUREMENT_ID=G-XXXXXXX
```

`apps/frontend-mobile/.env`

```env
APP_PLATFORM=mobile
APP_DOMAIN=https://m.example.com
API_BASE_URL=https://api.example.com
GA_MEASUREMENT_ID=G-XXXXXXX
```

### 16.3 HTTPS

- `www.example.com`
- `m.example.com`
- `api.example.com`

세 도메인 모두 HTTPS를 기본 전제로 한다.

세션 쿠키가 `Secure` 속성을 사용하므로, 운영 환경은 HTTPS가 필수다.

### 16.4 Nginx / CDN 역할

- 도메인별 앱 라우팅
- UA 및 `site_preference` 기반 리다이렉트
- 정적 자산 및 캐시 정책 제어
- 인증 원천은 API가 유지

## 17. 테스트 전략

### 17.1 공유 패키지

- 타입/헬퍼/API 클라이언트 단위 테스트

### 17.2 PC 앱

- SSR 페이지 테스트
- 관리자/우측 레일/데스크톱 광고 배치 테스트

### 17.3 Mobile 앱

- 모바일 레이아웃/성능/광고 배치 테스트
- 번들 크기 및 렌더링 핵심 경로 점검

### 17.4 E2E

- `www -> m` 자동 전환
- `m -> www` 자동 전환
- `PC 보기 / 모바일 보기` 강제 전환
- 로그인 상태 공유
- 같은 게시글의 canonical/alternate 검증

## 18. 마이그레이션 단계

### 단계 1. PC 앱 신설

- 현재 `apps/web`에서 PC 기준 로직을 분리한다.
- 스타일과 테마를 그대로 유지한다.

### 단계 2. Mobile 앱 신설

- 공유 API와 인증 유틸을 사용하되, 화면은 모바일 전용으로 새 구현한다.

### 단계 3. 공유 패키지 추출

- `lib/api.ts`
- `lib/auth.ts`
- 타입 정의
- 환경 설정
- 추적 이벤트 래퍼

위 항목들을 `packages/shared-*`로 이동한다.

### 단계 4. 리다이렉트 도입

- 일부 공개 경로부터 적용 가능
- 최종적으로 전체 공개 경로에 적용

### 단계 5. 기존 앱 제거

- PC/Mobile 앱이 안정화되면 기존 `apps/web`를 제거한다.

## 19. 주요 리스크와 대응

### 리스크 1. 공유 경계 붕괴

문제:

- 편의를 위해 화면 컴포넌트를 공유하기 시작하면 다시 단일 앱 성격으로 회귀한다.

대응:

- `shared-*`에는 비주얼 없는 코드만 둔다.
- 화면 공유는 금지한다.

### 리스크 2. 세션 쿠키 오설정

문제:

- `.example.com` 쿠키 설정이 잘못되면 한쪽 도메인에서만 로그인되는 문제가 생긴다.

대응:

- API의 쿠키 발급 정책을 먼저 검증한다.
- 스테이징에서 `www / m / api` 조합으로 교차 테스트를 수행한다.

### 리스크 3. 모바일 앱 번들 비대화

문제:

- PC용 화면 로직이나 무거운 관리자/에디터 코드가 모바일 핵심 경로로 섞일 수 있다.

대응:

- 앱 단위 분리
- 관리자/에디터 지연 로딩
- 모바일 전용 컴포넌트 트리 유지

### 리스크 4. SEO 중복

문제:

- PC/Mobile이 같은 콘텐츠를 제공하면서 canonical/alternate가 어긋나면 중복 인덱싱 위험이 생긴다.

대응:

- 공개 페이지별 SEO 유틸을 앱별로 명시 구현한다.
- 테스트에 canonical/alternate 검증을 포함한다.

## 20. 최종 결론

권장 최종안은 다음과 같다.

- `apps/frontend-pc`와 `apps/frontend-mobile`을 독립 앱으로 운영한다.
- API 서버는 그대로 공유한다.
- 세션은 `.example.com` 기반 공유 쿠키를 사용한다.
- 공개 페이지는 SSR/ISR 중심으로 렌더링한다.
- SEO 기준 URL은 PC 도메인을 canonical 원본으로 둔다.
- 광고 배치는 앱별로 분리하되 정책은 공유한다.
- 추적 이벤트 스키마는 통합하고 플랫폼 차원만 분리한다.
- 현재 스타일과 테마는 유지하되, 레이아웃과 성능 전략은 앱별로 최적화한다.

이 구조는 “완전 분리”와 “유지보수 가능성”을 동시에 만족하는 현실적인 최적안이다.
