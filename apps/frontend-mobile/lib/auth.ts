export type SessionStatus = 'active' | 'pending_verification' | 'suspended';

export type SessionUser = {
  id: string;
  nickname: string;
  status: SessionStatus;
  permissions: string[];
};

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

async function readCookieHeader() {
  const { cookies } = await import('next/headers');
  const store = await cookies();
  const entries = store.getAll();

  return entries.map(({ name, value }) => `${name}=${value}`).join('; ');
}

function getApiBaseUrl() {
  return process.env.INTERNAL_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || '';
}
