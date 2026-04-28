'use client';

import { BoardEditorForm } from '../../../../components/admin/board-editor-form';
import { createAdminBoard } from '../../../../components/admin/admin-api';
import { AdminPageHeader } from '../../../../components/admin/admin-page-header';
import { AdminSection } from '../../../../components/admin/admin-section';

export default function AdminBoardNewPage() {
  return (
    <main style={{ display: 'grid', gap: '24px' }}>
      <AdminPageHeader
        eyebrow="운영"
        title="새 게시판"
        description="새 게시판의 기본 주소, 권한 정책, 광고 노출 기본값을 한 번에 정의한 뒤 리스트 허브로 연결합니다."
      />
      <AdminSection
        title="게시판 생성"
        description="운영팀이 바로 사용할 수 있도록 이름과 slug를 먼저 확정하고, 노출 상태와 읽기·쓰기 정책을 함께 저장합니다."
      >
        <div style={{ display: 'grid', gap: '16px' }}>
          <p style={{ margin: 0, color: '#667085', fontSize: '14px', lineHeight: 1.6 }}>
            생성 직후에는 게시판 허브에서 숨김·복구 상태와 기본 정책 요약을 다시 확인할 수 있습니다.
          </p>
          <BoardEditorForm
            mode="create"
            submitLabel="게시판 생성"
            onSubmit={async (payload) => {
              await createAdminBoard(payload);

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
