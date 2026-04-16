import { notFound } from 'next/navigation';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import { ReportTable } from '../../../components/admin/report-table';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'moderation.manage')) {
    notFound();
  }

  return (
    <div>
      <h2>신고 검토</h2>
      <p>신고 생성은 이미 공개 서비스에서 동작하며, 상세 검토 UI는 다음 작업에서 확장합니다.</p>
      <ReportTable
        rows={[]}
        emptyMessage="열린 신고 목록 API는 아직 연결되지 않았습니다. 현재는 권한 기반 콘솔 진입과 메뉴 노출만 고정했습니다."
      />
    </div>
  );
}
