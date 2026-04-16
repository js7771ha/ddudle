export type SessionStatus = 'pending_verification' | 'active' | 'suspended';

export type SessionUser = {
  id: string;
  nickname: string;
  status: SessionStatus;
  permissions: string[];
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieHeader = await readCookieHeader();
  const response = await fetch(`${getApiBaseUrl()}/auth/me`, {
    cache: 'no-store',
    headers: cookieHeader ? { cookie: cookieHeader } : undefined,
  });

  if (!response.ok) {
    return null;
  }

  return response.json() as Promise<SessionUser>;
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
  return (process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3001').replace(/\/$/, '');
}
