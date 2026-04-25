import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../components/admin/admin-api';
import { AdminPageHeader } from '../../../components/admin/admin-page-header';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import { AdminSection } from '../../../components/admin/admin-section';
import { MemberTable } from '../../../components/admin/member-table';
import type { AdminMembersResponse } from '../../../components/admin/admin-types';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminMembersPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'member.manage')) {
    notFound();
  }

  const response = await fetchAdminJson<AdminMembersResponse>('/admin/members');

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="회원 관리"
        description="회원 상태와 현재 부여된 운영 권한 코드를 함께 확인합니다."
      />
      <AdminSection
        title="회원 상태 조정"
        description="회원 상태는 즉시 저장되며, 운영 권한 코드는 읽기 전용으로 함께 표시됩니다."
      >
        <MemberTable members={response.items} />
      </AdminSection>
    </main>
  );
}
