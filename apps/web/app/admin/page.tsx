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
    <div>
      <h2>운영 권한 요약</h2>
      <p>현재 계정에 허용된 운영 모듈만 표시합니다.</p>
      <ul>
        {navItems.map((item) => (
          <li key={item.href}>
            <Link href={item.href}>{item.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
