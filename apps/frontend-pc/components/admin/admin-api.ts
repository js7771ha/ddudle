import { getClientApiBaseUrl, getServerApiBaseUrl } from '../../lib/runtime-config';
import type {
  AdminBoard,
  AdminBoardCreateRequest,
  AdminBoardCreateResponse,
  AdminBoardUpdateRequest,
  AdminBoardUpdateResponse,
  AdminBoardVisibilityResponse,
} from './admin-types';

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

async function readAdminBoardResponse<
  T extends AdminBoardCreateResponse | AdminBoardUpdateResponse | AdminBoardVisibilityResponse,
>(response: Response): Promise<AdminBoard> {
  const data = await response.json() as T;

  return data.board;
}

export async function updateAdminBoardVisibility(slug: string, isActive: boolean): Promise<AdminBoard> {
  const response = await fetch(`${getClientApiBaseUrl()}/admin/boards/${encodeURIComponent(slug)}/visibility`, {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({ isActive }),
  });

  if (!response.ok) {
    throw new Error(`게시판 ${isActive ? '복구' : '숨김'} 실패 (${response.status})`);
  }

  return readAdminBoardResponse<AdminBoardVisibilityResponse>(response);
}

export async function createAdminBoard(payload: AdminBoardCreateRequest): Promise<AdminBoard> {
  const response = await fetch(`${getClientApiBaseUrl()}/admin/boards`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`게시판 생성 실패 (${response.status})`);
  }

  return readAdminBoardResponse<AdminBoardCreateResponse>(response);
}

export async function updateAdminBoard(
  slug: string,
  payload: AdminBoardUpdateRequest,
): Promise<AdminBoard> {
  const response = await fetch(`${getClientApiBaseUrl()}/admin/boards/${encodeURIComponent(slug)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`게시판 저장 실패 (${response.status})`);
  }

  return readAdminBoardResponse<AdminBoardUpdateResponse>(response);
}
