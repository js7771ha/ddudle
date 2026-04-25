import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../components/admin/admin-api';
import { AdminBadge } from '../../../components/admin/admin-badge';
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
  const statusSummary = [
    { status: 'OPEN', label: '검토 대기', tone: 'warning' as const },
    { status: 'RESOLVED', label: '조치 완료', tone: 'success' as const },
    { status: 'DISMISSED', label: '기각', tone: 'default' as const },
  ];

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="신고 검토"
        description="열린 신고를 우선순위 큐처럼 검토하고, 상태 배지와 접수 시각으로 빠르게 처리 순서를 정리합니다."
      />
      <AdminSection
        title="접수된 신고 큐"
        description="신고 대상, 사유, 상태, 접수 시각을 한 줄 단위로 확인하는 고밀도 운영 뷰입니다."
      >
        <div
          data-report-queue-summary="true"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              minWidth: '120px',
              padding: '12px 14px',
              borderRadius: '14px',
              background: '#f8fafc',
              border: '1px solid rgba(15, 23, 42, 0.08)',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#475467' }}>총 신고</div>
            <div style={{ marginTop: '4px', fontSize: '22px', fontWeight: 800, color: '#0f172a' }}>
              {response.items.length}건
            </div>
          </div>
          {statusSummary.map((item) => (
            <div
              key={item.status}
              style={{
                minWidth: '132px',
                display: 'grid',
                gap: '8px',
                padding: '12px 14px',
                borderRadius: '14px',
                background: '#f8fafc',
                border: '1px solid rgba(15, 23, 42, 0.08)',
              }}
            >
              <AdminBadge label={item.label} tone={item.tone} />
              <strong style={{ fontSize: '18px', color: '#0f172a' }}>
                {response.items.filter((row) => row.status === item.status).length}건
              </strong>
            </div>
          ))}
        </div>
        <ReportTable
          rows={response.items}
          emptyMessage="열린 신고가 없습니다."
        />
      </AdminSection>
    </main>
  );
}
