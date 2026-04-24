import { ApiRequestError, createApiClient } from '@ddudle/shared-api/client';
import { createBoardApi } from '@ddudle/shared-api/board';
import { getServerApiBaseUrl } from '@ddudle/shared-config/env';
import type {
  BoardAdPolicy,
  IdentityMode,
  PublicBoardPageResponse,
  PublicBoardPostSummary,
  PublicBoardsResponse,
  PublicBoardSummary,
  PublicComment,
  PublicPostPageResponse,
  WriteRule,
} from '@ddudle/shared-types/api';
export { ApiRequestError };
export type {
  BoardAdPolicy,
  IdentityMode,
  PublicBoardPageResponse,
  PublicBoardPostSummary,
  PublicBoardsResponse,
  PublicBoardSummary,
  PublicComment,
  PublicPostPageResponse,
  WriteRule,
} from '@ddudle/shared-types/api';

export async function fetchJson<T>(path: string): Promise<T> {
  return createApiClient({ baseUrl: getApiBaseUrl() }).get<T>(path, {
    next: { revalidate: 30 },
  });
}

export function getPublicBoards() {
  return createBoardApi(getApiBaseUrl()).getPublicBoards({
    next: { revalidate: 30 },
  });
}

export function getPublicBoardPage(slug: string) {
  return createBoardApi(getApiBaseUrl()).getPublicBoardPage(slug, {
    next: { revalidate: 30 },
  });
}

export function getPublicPostPage(postId: string) {
  return createBoardApi(getApiBaseUrl()).getPublicPostPage(postId, {
    next: { revalidate: 30 },
  });
}

function getApiBaseUrl() {
  return getServerApiBaseUrl();
}
