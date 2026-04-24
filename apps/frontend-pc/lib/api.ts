import { ApiRequestError, createApiClient } from '@ddudle/shared-api/client';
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
  return fetchJson<PublicBoardsResponse>('/boards');
}

export function getPublicBoardPage(slug: string) {
  return fetchJson<PublicBoardPageResponse>(`/boards/${slug}`);
}

export function getPublicPostPage(postId: string) {
  return fetchJson<PublicPostPageResponse>(`/posts/${postId}`);
}

function getApiBaseUrl() {
  return getServerApiBaseUrl();
}
