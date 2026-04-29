import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../components/admin/admin-api';
import { AdminPageHeader } from '../../../components/admin/admin-page-header';
import { BoardList } from '../../../components/admin/board-list';
import { hasAdminPermission } from '../../../components/admin/admin-nav';
import { AdminSection } from '../../../components/admin/admin-section';
import type { AdminBoardsResponse } from '../../../components/admin/admin-types';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminBoardsPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'board.manage')) {
    notFound();
  }

  const response = await fetchAdminJson<AdminBoardsResponse>('/admin/boards');

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="게시판 관리"
        description="1depth부터 3depth 리프까지 한 허브에서 경로, depth, 정책, 광고 요약을 확인하고 수정 또는 숨김 조치를 바로 실행합니다."
        actions={(
          <Link
            href="/admin/boards/new"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 16px',
              borderRadius: '12px',
              background: '#0f172a',
              color: '#ffffff',
              textDecoration: 'none',
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            새 게시판 추가
          </Link>
        )}
      />
      <AdminSection
        title="등록된 게시판"
        description="트리 위치와 pathSlug를 함께 확인하고, 상세 수정, 하위 추가, 숨김·복구 액션을 분리해서 운영합니다."
      >
        <BoardList boards={response.items} />
      </AdminSection>
    </main>
  );
}
