import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../components/admin/admin-api';
import { AdminPageHeader } from '../../../components/admin/admin-page-header';
import { BoardPolicyForm } from '../../../components/admin/board-policy-form';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import { AdminSection } from '../../../components/admin/admin-section';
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
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="게시판 관리"
        description="게시판 정책과 광고 노출 여부를 운영 권한으로 조정합니다."
      />
      <AdminSection
        title="정책 및 광고 노출"
        description="게시판별 공개 범위, 작성자 표기, 광고 노출 위치를 한 화면에서 함께 관리합니다."
      >
        <BoardPolicyForm boards={response.items} />
      </AdminSection>
    </main>
  );
}
