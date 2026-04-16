import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../components/admin/admin-api';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import { ReportTable } from '../../../components/admin/report-table';
import type { AdminReportsResponse } from '../../../components/admin/admin-types';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'moderation.manage')) {
    notFound();
  }

  const response = await fetchAdminJson<AdminReportsResponse>('/admin/reports');

  return (
    <div>
      <h2>신고 검토</h2>
      <p>열린 신고를 최근 접수 순으로 확인합니다.</p>
      <ReportTable
        rows={response.items}
        emptyMessage="열린 신고가 없습니다."
      />
    </div>
  );
}
