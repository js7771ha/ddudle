import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../components/admin/admin-api';
import { AdminPageHeader } from '../../../components/admin/admin-page-header';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import { AdminSection } from '../../../components/admin/admin-section';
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
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="신고 검토"
        description="열린 신고를 최근 접수 순으로 확인합니다."
      />
      <AdminSection
        title="접수된 신고"
        description="신고 대상, 상태, 접수 시각을 한 화면에서 빠르게 스캔할 수 있게 정리합니다."
      >
        <div data-report-queue-summary="true" style={{ display: 'none' }} />
        <ReportTable
          rows={response.items}
          emptyMessage="열린 신고가 없습니다."
        />
      </AdminSection>
    </main>
  );
}
