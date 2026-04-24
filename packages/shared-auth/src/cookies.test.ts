import { describe, expect, it } from 'vitest';
import { buildSessionCookieOptions, buildSitePreferenceCookieOptions } from './cookies';

describe('공유 쿠키 설정', () => {
  it('세션 쿠키는 .example.com 범위의 HttpOnly 쿠키다', () => {
    expect(buildSessionCookieOptions()).toMatchObject({
      domain: '.example.com',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
    });
  });

  it('사이트 전환 쿠키는 JS에서 쓸 수 있다', () => {
    expect(buildSitePreferenceCookieOptions()).toMatchObject({
      domain: '.example.com',
      httpOnly: false,
      secure: true,
      sameSite: 'lax',
      path: '/',
    });
  });
});
