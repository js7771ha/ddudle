import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchAdminJson } from '../../../../components/admin/admin-api';
import { AdminBadge } from '../../../../components/admin/admin-badge';
import { BoardEditorForm } from '../../../../components/admin/board-editor-form';
import { AdminPageHeader } from '../../../../components/admin/admin-page-header';
import { hasAdminPermission } from '../../../../components/admin/admin-nav';
import { AdminSection } from '../../../../components/admin/admin-section';
import type { AdminBoardDetailResponse } from '../../../../components/admin/admin-types';
import { getSessionUser } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

type AdminBoardDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function AdminBoardDetailPage({ params }: AdminBoardDetailPageProps) {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'board.manage')) {
    notFound();
  }

  const { slug } = await params;
  const response = await fetchAdminJson<AdminBoardDetailResponse>(`/admin/boards/${slug}`);
  const board = response.board;

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="게시판 상세"
        description="게시판 주소, 권한 정책, 광고 노출 조합을 한 화면에서 조정하고 저장 후 상세 경로를 그대로 이어갑니다."
        actions={(
          <Link
            href="/admin/boards"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 16px',
              borderRadius: '12px',
              border: '1px solid rgba(15, 23, 42, 0.12)',
              color: '#0f172a',
              textDecoration: 'none',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              background: '#ffffff',
            }}
          >
            목록으로 돌아가기
          </Link>
        )}
      />
      <AdminSection
        title={board.name}
        description="현재 상태와 기본 주소를 먼저 확인한 뒤, 저장 버튼으로 운영 정책 변경을 즉시 반영합니다."
      >
        <div style={{ display: 'grid', gap: '16px' }}>
          <div
            style={{
              display: 'grid',
              gap: '12px',
              padding: '18px 20px',
              borderRadius: '18px',
              border: '1px solid rgba(15, 23, 42, 0.08)',
              background: '#f8fafc',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <strong style={{ fontSize: '14px', color: '#0f172a' }}>현재 상태</strong>
              <span data-board-current-status-badge="true">
                <AdminBadge
                  label={board.isActive ? '활성' : '숨김'}
                  tone={board.isActive ? 'success' : 'warning'}
                />
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 16px', color: '#475467' }}>
              <span>slug: {board.slug}</span>
              <span>정렬 순서: {board.sortOrder}</span>
            </div>
          </div>
          <p style={{ margin: 0, color: '#667085', fontSize: '14px', lineHeight: 1.6 }}>
            slug를 바꾸면 저장 후 새 상세 경로로 이동합니다. 목록 복귀는 상단 버튼으로 바로 처리할 수 있습니다.
          </p>
          <BoardEditorForm
            mode="edit"
            initialBoard={board}
            editSlug={board.slug}
            submitLabel="게시판 저장"
          />
        </div>
      </AdminSection>
    </main>
  );
}
