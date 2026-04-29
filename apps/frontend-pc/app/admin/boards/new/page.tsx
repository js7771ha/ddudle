import { notFound } from 'next/navigation';
import { createAdminBoard, fetchAdminJson } from '../../../../components/admin/admin-api';
import { BoardEditorForm } from '../../../../components/admin/board-editor-form';
import { AdminPageHeader } from '../../../../components/admin/admin-page-header';
import { hasAdminPermission } from '../../../../components/admin/admin-nav';
import { AdminSection } from '../../../../components/admin/admin-section';
import type {
  AdminBoardCreateRequest,
  AdminBoardsResponse,
} from '../../../../components/admin/admin-types';
import { getSessionUser } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

type AdminBoardNewSearchParams = {
  parentId?: string | string[] | undefined;
};

type AdminBoardNewPageProps = {
  searchParams?: Promise<AdminBoardNewSearchParams>;
};

export default async function AdminBoardNewPage({ searchParams }: AdminBoardNewPageProps) {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminPermission(user.permissions, 'board.manage')) {
    notFound();
  }

  const response = await fetchAdminJson<AdminBoardsResponse>('/admin/boards');
  const parentId = readParentId(searchParams ? await searchParams : undefined);
  const selectedParent = response.items.find((board) => board.id === parentId && board.depth < 3) ?? null;
  const targetDepth = selectedParent ? selectedParent.depth + 1 : 1;

  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="새 게시판"
        description="최상위 1depth부터 depth 3 리프 게시판까지 같은 편집기에서 생성하고, 부모 선택으로 경로를 안전하게 이어갑니다."
      />
      <AdminSection
        title="게시판 생성"
        description="운영팀이 바로 사용할 수 있도록 트리 위치를 먼저 정한 뒤 이름과 slug, 노출 상태, 읽기·쓰기 정책을 함께 저장합니다."
      >
        <div style={{ display: 'grid', gap: '16px' }}>
          <p style={{ margin: 0, color: '#667085', fontSize: '14px', lineHeight: 1.6 }}>
            {selectedParent
              ? `${selectedParent.name} 아래에 ${targetDepth}depth 게시판을 생성합니다. 생성 직후에는 게시판 허브에서 경로와 상태를 다시 확인할 수 있습니다.`
              : '생성 직후에는 게시판 허브에서 숨김·복구 상태와 기본 정책, 경로 요약을 다시 확인할 수 있습니다.'}
          </p>
          <BoardEditorForm
            mode="create"
            submitLabel="게시판 생성"
            availableParents={response.items}
            selectedParentId={selectedParent?.id ?? null}
            onSubmit={async (payload) => {
              await createAdminBoard(payload as AdminBoardCreateRequest);

              if (typeof window !== 'undefined') {
                window.location.assign('/admin/boards');
              }
            }}
          />
        </div>
      </AdminSection>
    </main>
  );
}

function readParentId(searchParams?: AdminBoardNewSearchParams) {
  const rawValue = Array.isArray(searchParams?.parentId)
    ? searchParams.parentId[0]
    : searchParams?.parentId;

  if (!rawValue) {
    return null;
  }

  const numericValue = Number(rawValue);

  return Number.isInteger(numericValue) ? numericValue : null;
}
