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
        description="게시판 운영 허브에서 상태, 노출 정책, 광고 요약을 빠르게 훑고 수정 또는 숨김 조치를 바로 실행합니다."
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
        description="정렬 순서와 정책 요약을 한 줄로 확인하고, 상세 수정과 숨김·복구 액션을 분리해서 운영합니다."
      >
        <BoardList boards={response.items} />
      </AdminSection>
    </main>
  );
}
