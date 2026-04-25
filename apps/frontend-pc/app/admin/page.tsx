import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdminPageHeader } from '../../components/admin/admin-page-header';
import { AdminSection } from '../../components/admin/admin-section';
import { AdminStatCard } from '../../components/admin/admin-stat-card';
import { getVisibleAdminNavItems, hasAdminConsoleAccess } from '../../components/admin/admin-nav';
import { getSessionUser } from '../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminHomePage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminConsoleAccess(user.permissions)) {
    notFound();
  }

  const navItems = getVisibleAdminNavItems(user.permissions);

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="운영 콘솔"
        description="권한이 있는 모듈만 표시되며, 운영 현황과 빠른 진입점을 한 번에 확인할 수 있습니다."
      />

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' }}>
        <AdminStatCard label="권한 있는 모듈 수" value={`${navItems.length}`} />
        <AdminStatCard label="시스템 상태" value="정상" tone="success" />
        <AdminStatCard label="대기 중인 신고" value="0건" tone="warning" />
      </section>

      <AdminSection title="빠른 진입" description="지금 접근 가능한 운영 모듈입니다.">
        <div style={{ display: 'grid', gap: '12px' }}>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 18px',
                borderRadius: '16px',
                background: '#f8fafc',
                color: '#0f172a',
                textDecoration: 'none',
                fontWeight: 700,
              }}
            >
              <span>{item.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </AdminSection>
    </main>
  );
}
