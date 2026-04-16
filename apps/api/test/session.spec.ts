import { afterEach, describe, expect, it } from '@jest/globals';
import { clearSessionCookie, createSessionCookie } from '../src/modules/auth/session';

describe('session cookie helpers', () => {
  afterEach(() => {
    delete process.env.NODE_ENV;
    delete process.env.SESSION_COOKIE_SECURE;
  });

  it('keeps the auth cookie workable on local HTTP development', () => {
    process.env.NODE_ENV = 'development';

    expect(createSessionCookie('opaque-token')).not.toContain('; Secure');
    expect(clearSessionCookie()).not.toContain('; Secure');
  });

  it('marks the auth cookie as secure in production', () => {
    process.env.NODE_ENV = 'production';

    expect(createSessionCookie('opaque-token')).toContain('; Secure');
    expect(clearSessionCookie()).toContain('; Secure');
  });

  it('allows explicit secure-cookie mode outside production', () => {
    process.env.NODE_ENV = 'development';
    process.env.SESSION_COOKIE_SECURE = 'true';

    expect(createSessionCookie('opaque-token')).toContain('; Secure');
    expect(clearSessionCookie()).toContain('; Secure');
  });
});
