import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test';

const edgeBaseUrl = 'http://127.0.0.1:43020';
const desktopUserAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
const mobileUserAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)';

function edgeHeaders(host: string, extra: Record<string, string> = {}) {
  return {
    Host: host,
    ...extra,
  };
}

async function edgeGet(
  request: APIRequestContext,
  host: string,
  pathname: string,
  headers: Record<string, string> = {},
  maxRedirects = 20,
) {
  return request.get(`${edgeBaseUrl}${pathname}`, {
    headers: edgeHeaders(host, headers),
    maxRedirects,
  });
}

async function loginThroughEdge(request: APIRequestContext, host: string) {
  const response = await request.post(`${edgeBaseUrl}/api/auth/login`, {
    headers: edgeHeaders(host, {
      'content-type': 'application/json',
    }),
    data: JSON.stringify({
      email: 'admin@example.com',
      password: 'Password123!',
    }),
  });

  expect(response.status()).toBe(200);
  return response;
}

function readSessionCookie(response: APIResponse) {
  const setCookie = response.headers()['set-cookie'] ?? '';
  const sessionCookie = setCookie.split(';')[0];

  expect(setCookie).toContain('ddudle_session=');
  expect(setCookie).toContain('Domain=.example.com');

  return sessionCookie;
}

test('모바일 UA는 www 요청 시 m 도메인으로 이동한다', async ({ request }) => {
  const response = await edgeGet(
    request,
    'www.example.com',
    '/home',
    {
      'user-agent': mobileUserAgent,
    },
    0,
  );

  expect(response.status()).toBe(307);
  expect(response.headers().location).toBe('https://m.example.com/home');
});

test('www 공개 홈은 데스크톱 UA에서 PC 페이지를 유지한다', async ({ request }) => {
  const response = await edgeGet(request, 'www.example.com', '/home', {
    'user-agent': desktopUserAgent,
  });
  const html = await response.text();

  expect(response.status()).toBe(200);
  expect(html).toContain('커뮤니티 홈');
  expect(html).toContain('게시판 바로가기');
});

test('www에서 받은 세션 쿠키는 m 도메인 API에도 전달된다', async ({ request }) => {
  const loginResponse = await loginThroughEdge(request, 'www.example.com');
  const sessionCookie = readSessionCookie(loginResponse);

  const sessionResponse = await edgeGet(request, 'm.example.com', '/api/auth/me', {
    Cookie: sessionCookie,
    'user-agent': mobileUserAgent,
  });
  const sessionUser = await sessionResponse.json();

  expect(sessionResponse.status()).toBe(200);
  expect(sessionUser).toMatchObject({
    id: 'admin-user',
    nickname: 'admin',
    status: 'active',
  });
  expect(sessionUser.permissions).toContain('moderation.manage');
});
