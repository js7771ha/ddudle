import { createHash, randomBytes } from 'node:crypto';

export const SESSION_COOKIE_NAME = 'ddudle_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export function createSessionCookie(sessionToken: string) {
  return `${SESSION_COOKIE_NAME}=${sessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}${getSecureAttribute()}`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${getSecureAttribute()}`;
}

export function createOpaqueToken() {
  return randomBytes(32).toString('base64url');
}

export function hashOpaqueToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function getSessionExpiryDate() {
  return new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
}

export function readSessionToken(cookieHeader: string | undefined) {
  return readCookie(cookieHeader, SESSION_COOKIE_NAME);
}

function getSecureAttribute() {
  return shouldUseSecureCookies() ? '; Secure' : '';
}

function shouldUseSecureCookies() {
  return process.env.NODE_ENV === 'production' || process.env.SESSION_COOKIE_SECURE === 'true';
}

function readCookie(cookieHeader: string | undefined, name: string) {
  if (!cookieHeader) {
    return null;
  }

  for (const part of cookieHeader.split(';')) {
    const [rawName, ...valueParts] = part.trim().split('=');
    if (rawName === name) {
      return valueParts.join('=');
    }
  }

  return null;
}
