import type {
  PublicBoardPageResponse,
  PublicBoardsResponse,
  PublicBoardTreeResponse,
  PublicPostPageResponse,
} from '@ddudle/shared-types/api';
import { createApiClient } from './client';

export function createBoardApi(baseUrl: string, cookieHeader?: string) {
  const client = createApiClient({ baseUrl, cookieHeader });

  return {
    getPublicBoards(init?: RequestInit) {
      return client.get<PublicBoardsResponse>('/boards', init);
    },
    getPublicBoardTree(init?: RequestInit) {
      return client.get<PublicBoardTreeResponse>('/boards/all', init);
    },
    getPublicBoardPage(slug: string, page = 1, init?: RequestInit) {
      const suffix = page > 1 ? `?page=${page}` : '';
      return client.get<PublicBoardPageResponse>(`/boards/${slug}${suffix}`, init);
    },
    getPublicPostPage(postId: string, init?: RequestInit) {
      return client.get<PublicPostPageResponse>(`/posts/${postId}`, init);
    },
  };
}
