import { COOKIE_DOMAIN } from '@ddudle/shared-config/domains';

export function buildSessionCookieOptions() {
  return {
    domain: COOKIE_DOMAIN,
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'lax' as const,
  };
}

export function buildSitePreferenceCookieOptions() {
  return {
    domain: COOKIE_DOMAIN,
    path: '/',
    httpOnly: false,
    secure: true,
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 24 * 30,
  };
}
