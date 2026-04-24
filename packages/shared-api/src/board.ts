import { SITE_DOMAINS } from '@ddudle/shared-config/domains';
import type { PublicBoardsResponse } from '@ddudle/shared-types/api';
import { createApiClient } from './client';

export function getPublicBoards(cookieHeader?: string) {
  return createApiClient({ baseUrl: SITE_DOMAINS.api, cookieHeader }).get<PublicBoardsResponse>('/boards');
}
