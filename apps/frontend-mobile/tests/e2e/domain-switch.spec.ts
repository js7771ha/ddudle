import { expect, test, type APIRequestContext } from '@playwright/test';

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

test('강제 모바일 쿠키가 있으면 데스크톱 UA여도 m 도메인으로 이동한다', async ({ request }) => {
  const response = await edgeGet(
    request,
    'www.example.com',
    '/home',
    {
      Cookie: 'site_preference=mobile',
      'user-agent': desktopUserAgent,
    },
    0,
  );

  expect(response.status()).toBe(307);
  expect(response.headers().location).toBe('https://m.example.com/home');
});

test('강제 PC 보기 쿠키가 있으면 모바일 UA여도 www 도메인으로 이동한다', async ({ request }) => {
  const response = await edgeGet(
    request,
    'm.example.com',
    '/home',
    {
      Cookie: 'site_preference=desktop',
      'user-agent': mobileUserAgent,
    },
    0,
  );

  expect(response.status()).toBe(307);
  expect(response.headers().location).toBe('https://www.example.com/home');
});

test('m 공개 홈은 모바일 콘텐츠를 유지한다', async ({ request }) => {
  const response = await edgeGet(request, 'm.example.com', '/home', {
    'user-agent': mobileUserAgent,
  });
  const html = await response.text();

  expect(response.status()).toBe(200);
  expect(html).toContain('모바일 공개 홈');
  expect(html).toContain('손안에서 빠르게 읽는 떠들 공개 피드');
});
