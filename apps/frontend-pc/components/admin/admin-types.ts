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
  id: number;
  depth: number;
  parentId: number | null;
  pathSlug: string;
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

export type AdminBoardEditorValues = {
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

export type AdminBoardEditableFields = Omit<AdminBoardEditorValues, 'slug'>;

export type AdminBoardsResponse = {
  items: AdminBoard[];
};

export type AdminBoardDetailResponse = {
  board: AdminBoard;
};

export type AdminBoardCreateRequest = AdminBoardEditorValues & {
  depth: number;
  parentId: number | null;
};

export type AdminBoardCreateResponse = {
  board: AdminBoard;
};

export type AdminBoardUpdateRequest = AdminBoardEditableFields;

export type AdminBoardUpdateResponse = {
  board: AdminBoard;
};

export type AdminBoardVisibilityResponse = {
  board: AdminBoard;
};

export type AdminMember = {
  id: number;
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
  id: number;
  targetType: 'POST' | 'COMMENT' | 'USER';
  targetId: number;
  reason: string;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
};

export type AdminReportsResponse = {
  items: AdminReport[];
};
