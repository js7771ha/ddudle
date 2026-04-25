import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdminPageHeader } from '../../../components/admin/admin-page-header';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import { AdminSection } from '../../../components/admin/admin-section';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminAdsPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'ads.manage')) {
    notFound();
  }

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="광고 정책"
        description="보드별 광고 노출 제어는 게시판 정책과 연결되어 있어 운영 흐름을 한곳으로 정리합니다."
      />
      <AdminSection
        title="게시판 정책 화면에서 함께 관리합니다"
        description="광고 슬롯 노출 여부는 게시판별 읽기·쓰기 정책과 함께 조정해야 맥락이 유지됩니다."
      >
        <div style={{ display: 'grid', gap: '12px' }}>
          <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            보드별 광고 노출 제어는 게시판 관리 화면에서 정책과 함께 조정합니다.
          </p>
          <div>
            <Link
              href="/admin/boards"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 16px',
                borderRadius: '12px',
                background: '#f8fafc',
                color: '#0f172a',
                textDecoration: 'none',
                fontWeight: 700,
              }}
            >
              게시판 관리로 이동
            </Link>
          </div>
        </div>
      </AdminSection>
    </main>
  );
}
