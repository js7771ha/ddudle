import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../components/admin/admin-api';
import { AdminBadge } from '../../../components/admin/admin-badge';
import { AdminPageHeader } from '../../../components/admin/admin-page-header';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import { AdminSection } from '../../../components/admin/admin-section';
import { MemberTable } from '../../../components/admin/member-table';
import type { AdminMembersResponse, MemberStatus } from '../../../components/admin/admin-types';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminMembersPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'member.manage')) {
    notFound();
  }

  const response = await fetchAdminJson<AdminMembersResponse>('/admin/members');
  const memberSummary: Array<{
    label: string;
    status: MemberStatus;
    tone: 'success' | 'warning' | 'danger';
  }> = [
    { label: '활동 중', status: 'ACTIVE', tone: 'success' },
    { label: '인증 대기', status: 'PENDING_VERIFICATION', tone: 'warning' },
    { label: '정지', status: 'SUSPENDED', tone: 'danger' },
  ];

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="회원 관리"
        description="회원 상태 조정, 인증 현황, 운영 권한 분포를 한 화면에서 확인하는 고밀도 운영 화면입니다."
        actions={(
          <div
            data-member-summary="true"
            style={{
              minWidth: '240px',
              display: 'grid',
              gap: '10px',
              padding: '16px 18px',
              borderRadius: '18px',
              background: '#ffffff',
              border: '1px solid rgba(15, 23, 42, 0.08)',
              boxShadow: '0 18px 40px rgba(15, 23, 42, 0.06)',
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 800, color: '#475467' }}>상태별 회원 수</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {memberSummary.map((item) => (
                <div key={item.status} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <AdminBadge label={item.label} tone={item.tone} />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                    {response.items.filter((member) => member.status === item.status).length}명
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      />
      <AdminSection
        title="회원 상태 조정"
        description="상태 배지로 현재 상태를 먼저 스캔하고, 드롭다운으로 즉시 조정합니다. 운영 권한 코드는 읽기 전용으로 유지됩니다."
      >
        <MemberTable members={response.items} />
      </AdminSection>
    </main>
  );
}
