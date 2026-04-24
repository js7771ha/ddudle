import Link from 'next/link';
import { notFound } from 'next/navigation';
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
    <main>
      <header>
        <h1>운영 콘솔</h1>
        <p>시스템 관리 및 콘텐츠 중재를 위한 공간입니다.</p>
      </header>

      <section>
        <h2>운영 권한 요약</h2>
        <p>현재 계정에 허용된 운영 모듈만 표시합니다.</p>
        <div className="sidebar-widget" style={{ maxWidth: '600px' }}>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {navItems.map((item) => (
              <li key={item.href} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                <Link href={item.href} style={{ fontSize: '1.125rem', fontWeight: 500 }}>
                  {item.label} &rarr;
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section style={{ marginTop: '2rem' }}>
        <h2>관리 시스템 현황</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="sidebar-widget">
            <h3>서버 상태</h3>
            <p style={{ color: 'green' }}>● 정상</p>
          </div>
          <div className="sidebar-widget">
            <h3>대기 중인 신고</h3>
            <p>0건</p>
          </div>
        </div>
      </section>
    </main>
  );
}
