import { createHmac, timingSafeEqual } from 'node:crypto';

const SESSION_COOKIE_NAME = 'ddudle_session';

export function createSessionCookie(userId: string) {
  const maxAge = 60 * 60 * 24 * 7;
  const value = createSessionToken(userId);

  return `${SESSION_COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function readSessionUserId(cookieHeader: string | undefined) {
  const token = readCookie(cookieHeader, SESSION_COOKIE_NAME);
  if (!token) {
    return null;
  }

  const [userId, providedSignature] = token.split('.');
  if (!userId || !providedSignature) {
    return null;
  }

  const expectedSignature = sign(userId);
  const providedBuffer = Buffer.from(providedSignature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (providedBuffer.length !== expectedBuffer.length) {
    return null;
  }

  if (!timingSafeEqual(providedBuffer, expectedBuffer)) {
    return null;
  }

  return userId;
}

function createSessionToken(userId: string) {
  return `${userId}.${sign(userId)}`;
}

function sign(userId: string) {
  return createHmac('sha256', getSessionSecret()).update(userId).digest('base64url');
}

function getSessionSecret() {
  return process.env.JWT_ACCESS_SECRET ?? 'ddudle-dev-session-secret';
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
