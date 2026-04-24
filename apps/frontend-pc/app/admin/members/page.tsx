import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../components/admin/admin-api';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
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
    <div>
      <h2>회원 관리</h2>
      <p>회원 상태와 현재 부여된 운영 권한 코드를 함께 확인합니다.</p>
      <MemberTable members={response.items} />
    </div>
  );
}
