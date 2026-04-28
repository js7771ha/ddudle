export type AdminPermission =
  | 'board.manage'
  | 'member.manage'
  | 'moderation.manage'
  | 'ads.manage';

export type IdentityMode = 'NICKNAME' | 'PUBLIC_ANONYMOUS' | 'REAL_NAME';
export type AccessRule = 'PUBLIC' | 'VERIFIED_MEMBER';
export type WriteRule = 'VERIFIED_MEMBER';
export type MemberStatus = 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED';

export type AdminBoard = {
  id: string;
  slug: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
  identityMode: IdentityMode;
  readRule: AccessRule;
  writeRule: WriteRule;
  boardTopAd: boolean;
  boardListMiddleAd: boolean;
  postTopAd: boolean;
  postBottomAd: boolean;
};

export type AdminBoardEditorInput = {
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  identityMode: IdentityMode;
  readRule: AccessRule;
  writeRule: WriteRule;
  boardTopAd: boolean;
  boardListMiddleAd: boolean;
  postTopAd: boolean;
  postBottomAd: boolean;
};

export type AdminBoardsResponse = {
  items: AdminBoard[];
};

export type AdminBoardDetailResponse = {
  board: AdminBoard;
};

export type AdminBoardCreateRequest = AdminBoardEditorInput;

export type AdminBoardCreateResponse = {
  board: AdminBoard;
};

export type AdminBoardUpdateRequest = AdminBoardEditorInput;

export type AdminBoardUpdateResponse = {
  board: AdminBoard;
};

export type AdminBoardVisibilityResponse = {
  board: AdminBoard;
};

export type AdminMember = {
  id: string;
  email: string;
  nickname: string;
  status: MemberStatus;
  emailVerifiedAt: string | null;
  permissions: string[];
};

export type AdminMembersResponse = {
  items: AdminMember[];
};

export type AdminReport = {
  id: string;
  targetType: 'POST' | 'COMMENT' | 'USER';
  targetId: string;
  reason: string;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
};

export type AdminReportsResponse = {
  items: AdminReport[];
};
