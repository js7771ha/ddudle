import { ApiRequestError, createApiClient } from '@ddudle/shared-api/client';
import { getServerApiBaseUrl } from '@ddudle/shared-config/env';
export type { SessionStatus, SessionUser } from '@ddudle/shared-types/auth';
import type { SessionStatus, SessionUser } from '@ddudle/shared-types/auth';

export async function getSessionUser(): Promise<SessionUser | null> {
  const baseUrl = getApiBaseUrl();
  const cookieHeader = await readCookieHeader();

  try {
    return await createApiClient({
      baseUrl,
      cookieHeader: cookieHeader || undefined,
    }).get<SessionUser>('/auth/me', {
      cache: 'no-store',
    });
  } catch (error) {
    if (error instanceof ApiRequestError) {
      return null;
    }

    throw error;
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

  if (entries.length === 0) {
    return '';
  }

  return entries.map(({ name, value }) => `${name}=${value}`).join('; ');
}

function getApiBaseUrl() {
  return getServerApiBaseUrl();
}
