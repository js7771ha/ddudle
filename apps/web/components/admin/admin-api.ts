import 'server-only';
import { cookies } from 'next/headers';
import { getServerApiBaseUrl } from '../../lib/runtime-config';

export async function fetchAdminJson<T>(path: string): Promise<T> {
  const cookieHeader = await readCookieHeader();
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    cache: 'no-store',
    headers: cookieHeader ? { cookie: cookieHeader } : undefined,
  });

  if (!response.ok) {
    throw new Error(`admin request failed for ${path} (${response.status})`);
  }

  return response.json() as Promise<T>;
}

async function readCookieHeader() {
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
