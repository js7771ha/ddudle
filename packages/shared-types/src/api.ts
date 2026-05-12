export type IdentityMode = 'NICKNAME' | 'PUBLIC_ANONYMOUS' | 'REAL_NAME';
export type WriteRule = 'VERIFIED_MEMBER';
export type PublicBoardDepth = 1 | 2 | 3;

export type PublicBoardSummary = {
  id: number;
  slug: string;
  name: string;
  depth: PublicBoardDepth;
  pathSlug: string;
  hasChildren: boolean;
  sortOrder: number;
  readRule: 'PUBLIC';
  writeRule: WriteRule;
  identityMode: IdentityMode;
};

export type BoardAdPolicy = {
  boardSlug: string;
  boardTopAd: boolean;
  boardListMiddleAd: boolean;
  postTopAd: boolean;
  postBottomAd: boolean;
};

export type PublicBoardPostSummary = {
  id: number;
  title: string;
  authorName: string;
  createdAt: string;
  commentCount: number;
};

export type PublicBoardNodeSummary = {
  id: number;
  slug: string;
  name: string;
  depth: PublicBoardDepth;
  pathSlug: string;
  hasChildren: boolean;
};

export type PublicBoardsResponse = {
  items: PublicBoardSummary[];
};

export type PublicBoardTreeNode = {
  id: number;
  slug: string;
  name: string;
  depth: PublicBoardDepth;
  pathSlug: string;
  children: PublicBoardTreeNode[];
};

export type PublicBoardTreeResponse = {
  items: PublicBoardTreeNode[];
};

export type PublicBoardPageResponse = {
  board: {
    id: number;
    slug: string;
    name: string;
    depth: PublicBoardDepth;
    pathSlug: string;
    identityMode: IdentityMode;
    writeRule: WriteRule;
    hasChildren: boolean;
  };
  children: PublicBoardNodeSummary[];
  posts: PublicBoardPostSummary[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
  adPolicy: BoardAdPolicy;
};

export type PublicComment = {
  id: number;
  authorName: string;
  contentMarkdown: string;
  createdAt: string;
  imageObjectKeys: string[];
};

export type PublicPostPageResponse = {
  post: {
    id: number;
    title: string;
    contentHtml: string;
    createdAt: string;
    authorName: string;
    imageObjectKeys: string[];
    board: {
      slug: string;
      name: string;
      pathSlug: string;
    };
  };
  comments: PublicComment[];
  adPolicy: BoardAdPolicy;
};
