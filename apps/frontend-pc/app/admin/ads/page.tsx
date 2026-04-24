import Link from 'next/link';
import { notFound } from 'next/navigation';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminAdsPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'ads.manage')) {
    notFound();
  }

  return (
    <div>
      <h2>광고 정책</h2>
      <p>보드별 광고 노출 제어는 게시판 관리 화면에서 정책과 함께 조정합니다.</p>
      <p>
        <Link href="/admin/boards">게시판 관리로 이동</Link>
      </p>
    </div>
  );
}
