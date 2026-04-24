export type SessionStatus = 'pending_verification' | 'active' | 'suspended';

export type SessionUser = {
  id: string;
  nickname: string;
  status: SessionStatus;
  permissions: string[];
};
