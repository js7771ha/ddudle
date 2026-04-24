import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../components/admin/admin-api';
import { BoardPolicyForm } from '../../../components/admin/board-policy-form';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import type { AdminBoardsResponse } from '../../../components/admin/admin-types';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminBoardsPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'board.manage')) {
    notFound();
  }

  const response = await fetchAdminJson<AdminBoardsResponse>('/admin/boards');

  return (
    <div>
      <h2>게시판 관리</h2>
      <p>게시판 정책과 광고 노출 여부를 운영 권한으로 조정합니다.</p>
      <BoardPolicyForm boards={response.items} />
    </div>
  );
}
