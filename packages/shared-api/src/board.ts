import type {
  PublicBoardPageResponse,
  PublicBoardsResponse,
  PublicPostPageResponse,
} from '@ddudle/shared-types/api';
import { createApiClient } from './client';

export function createBoardApi(baseUrl: string, cookieHeader?: string) {
  const client = createApiClient({ baseUrl, cookieHeader });

  return {
    getPublicBoards(init?: RequestInit) {
      return client.get<PublicBoardsResponse>('/boards', init);
    },
    getPublicBoardPage(slug: string, init?: RequestInit) {
      return client.get<PublicBoardPageResponse>(`/boards/${slug}`, init);
    },
    getPublicPostPage(postId: string, init?: RequestInit) {
      return client.get<PublicPostPageResponse>(`/posts/${postId}`, init);
    },
  };
}
