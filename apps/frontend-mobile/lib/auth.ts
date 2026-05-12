import { getServerApiBaseUrl } from '@ddudle/shared-config/env';
export type { SessionStatus, SessionUser } from '@ddudle/shared-types/auth';
import type { SessionStatus, SessionUser } from '@ddudle/shared-types/auth';

export async function getSessionUser(): Promise<SessionUser | null> {
  const baseUrl = getApiBaseUrl();

  if (!baseUrl) {
    return null;
  }

  const cookieHeader = await readCookieHeader();

  try {
    const response = await fetch(`${baseUrl}/auth/me`, {
      cache: 'no-store',
      headers: cookieHeader ? { cookie: cookieHeader } : undefined,
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as SessionUser;
  } catch {
    return null;
  }
}

export function getSessionStatusLabel(status: SessionStatus) {
  switch (status) {
    case 'active':
      return '활동 중';
    case 'suspended':
      return '정지됨';
    default:
      return '이메일 인증 대기';
  }
}

async function readCookieHeader() {
  const { cookies } = await import('next/headers');
  const store = await cookies();
  const entries = store.getAll();

  return entries.map(({ name, value }) => `${name}=${value}`).join('; ');
}

function getApiBaseUrl() {
  return getServerApiBaseUrl();
}
