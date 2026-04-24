import { getServerApiBaseUrl } from './runtime-config';

export type IdentityMode = 'NICKNAME' | 'PUBLIC_ANONYMOUS' | 'REAL_NAME';
export type WriteRule = 'VERIFIED_MEMBER';

export type PublicBoardSummary = {
  slug: string;
  name: string;
  sortOrder: number;
  readRule: 'PUBLIC';
  writeRule: WriteRule;
  identityMode: IdentityMode;
};

export type BoardAdPolicy = {
  boardSlug: string;
  showTopAd: boolean;
  showListMiddleAd: boolean;
  showBottomAd: boolean;
};

export type PublicBoardPostSummary = {
  id: string;
  title: string;
  authorName: string;
  createdAt: string;
  commentCount: number;
};

export type PublicBoardsResponse = {
  items: PublicBoardSummary[];
};

export type PublicBoardPageResponse = {
  board: {
    slug: string;
    name: string;
    identityMode: IdentityMode;
    writeRule: WriteRule;
  };
  posts: PublicBoardPostSummary[];
  adPolicy: BoardAdPolicy;
};

export type PublicComment = {
  id: string;
  authorName: string;
  contentMarkdown: string;
  createdAt: string;
  imageObjectKeys: string[];
};

export type PublicPostPageResponse = {
  post: {
    id: string;
    title: string;
    contentMarkdown: string;
    createdAt: string;
    authorName: string;
    imageObjectKeys: string[];
    board: {
      slug: string;
      name: string;
    };
  };
  comments: PublicComment[];
};

export class ApiRequestError extends Error {
  constructor(
    readonly path: string,
    readonly status: number,
  ) {
    super(`Request failed for ${path} (${status})`);
  }
}

export async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    next: { revalidate: 30 },
  });

  if (!response.ok) {
    throw new ApiRequestError(path, response.status);
  }

  return response.json() as Promise<T>;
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
