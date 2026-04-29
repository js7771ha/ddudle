import { ApiRequestError, createApiClient } from '@ddudle/shared-api/client';
import { createBoardApi } from '@ddudle/shared-api/board';
import { getServerApiBaseUrl } from '@ddudle/shared-config/env';
import type {
  BoardAdPolicy,
  IdentityMode,
  PublicBoardPageResponse,
  PublicBoardNodeSummary,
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
  PublicBoardNodeSummary,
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

export function getPublicBoardPage(pathSlug: string) {
  return createBoardApi(getApiBaseUrl())
    .getPublicBoardPage(pathSlug, {
      next: { revalidate: 30 },
    })
    .then((data) => ({
      ...data,
      adPolicy: normalizeBoardAdPolicy(data.adPolicy, data.board.slug),
    }));
}

export function getPublicPostPage(postId: string) {
  return createBoardApi(getApiBaseUrl())
    .getPublicPostPage(postId, {
      next: { revalidate: 30 },
    })
    .then((data) => ({
      ...data,
      adPolicy: normalizeBoardAdPolicy(data.adPolicy, data.post.board.slug),
    }));
}

function getApiBaseUrl() {
  return getServerApiBaseUrl();
}

function normalizeBoardAdPolicy(policy: Partial<BoardAdPolicy> | undefined, boardSlug: string): BoardAdPolicy {
  const { boardSlug: policyBoardSlug, ...rest } = policy ?? {};

  return {
    boardSlug: policyBoardSlug ?? boardSlug,
    boardTopAd: false,
    boardListMiddleAd: false,
    postTopAd: false,
    postBottomAd: false,
    ...rest,
  };
}
