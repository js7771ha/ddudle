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
  boardTopAd: boolean;
  boardListMiddleAd: boolean;
  postTopAd: boolean;
  postBottomAd: boolean;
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
  adPolicy: BoardAdPolicy;
};
