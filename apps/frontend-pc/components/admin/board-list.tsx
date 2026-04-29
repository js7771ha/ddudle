'use client';

import Link from 'next/link';
import { useState } from 'react';
import { updateAdminBoardVisibility } from './admin-api';
import { AdminBadge } from './admin-badge';
import type { AdminBoard } from './admin-types';

type BoardListProps = {
  boards: AdminBoard[];
};

export function BoardList({ boards: initialBoards }: BoardListProps) {
  const [boards, setBoards] = useState(initialBoards);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);
  const orderedBoards = orderBoardsForTree(boards);

  if (boards.length === 0) {
    return (
      <div
        data-board-list-empty-state="true"
        style={{
          display: 'grid',
          gap: '8px',
          padding: '20px',
          borderRadius: '18px',
          border: '1px dashed rgba(15, 23, 42, 0.18)',
          background: '#f8fafc',
        }}
      >
        <strong style={{ fontSize: '16px', color: '#0f172a' }}>등록된 게시판이 없습니다.</strong>
        <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.6, color: '#667085' }}>
          새 게시판 추가로 첫 게시판을 생성한 뒤 세부 정책을 채웁니다.
        </p>
      </div>
    );
  }

  return (
    <div data-board-list="true" style={{ display: 'grid', gap: '14px' }}>
      {notice ? <p style={noticeStyle}>{notice}</p> : null}
      {error ? <p style={errorStyle}>{error}</p> : null}
      <div
        style={{
          overflowX: 'auto',
          borderRadius: '18px',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          background: '#ffffff',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1080px' }}>
          <thead style={{ background: '#f8fafc' }}>
            <tr>
              <th style={tableHeadCellStyle}>이름</th>
              <th style={tableHeadCellStyle}>slug</th>
              <th style={tableHeadCellStyle}>상태</th>
              <th style={tableHeadCellStyle}>정렬</th>
              <th style={tableHeadCellStyle}>정책 요약</th>
              <th style={tableHeadCellStyle}>광고 요약</th>
              <th style={tableHeadCellStyle}>액션</th>
            </tr>
          </thead>
          <tbody>
            {orderedBoards.map((board) => {
              const isRowPending = pendingSlug === board.pathSlug;

              return (
                <tr
                  key={board.id}
                  style={{
                    borderTop: '1px solid rgba(15, 23, 42, 0.08)',
                    opacity: board.isActive ? 1 : 0.68,
                    background: board.isActive ? '#ffffff' : '#fcfcfd',
                  }}
                >
                  <td style={tableCellStyle}>
                    <div
                      style={{
                        display: 'grid',
                        gap: '4px',
                        paddingLeft: `${Math.max(board.depth - 1, 0) * 18}px`,
                      }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                        <span style={depthBadgeStyle}>{board.depth}depth</span>
                        {board.depth > 1 ? <span style={treeBranchStyle}>└</span> : null}
                        <strong style={{ fontSize: '14px', color: '#0f172a' }}>{board.name}</strong>
                      </div>
                      <code style={pathCodeStyle}>{board.pathSlug}</code>
                      <span style={subtleMetaStyle}>보드 ID {board.id}</span>
                    </div>
                  </td>
                  <td style={tableCellStyle}>
                    <div style={{ display: 'grid', gap: '6px' }}>
                      <code style={slugCodeStyle}>{board.slug}</code>
                      <span style={subtleMetaStyle}>path: {board.pathSlug}</span>
                    </div>
                  </td>
                  <td style={tableCellStyle}>
                    <div data-board-status-badge="true">
                      <AdminBadge {...getBoardStatusBadge(board.isActive)} />
                    </div>
                  </td>
                  <td style={tableCellStyle}>
                    <strong style={{ fontSize: '14px', color: '#0f172a' }}>{board.sortOrder}</strong>
                  </td>
                  <td style={tableCellStyle}>
                    <div style={{ display: 'grid', gap: '4px' }}>
                      <span style={summaryTextStyle}>작성자: {getIdentityModeLabel(board.identityMode)}</span>
                      <span style={summaryTextStyle}>읽기: {getAccessRuleLabel(board.readRule)}</span>
                      <span style={summaryTextStyle}>쓰기: {getWriteRuleLabel(board.writeRule)}</span>
                    </div>
                  </td>
                  <td style={tableCellStyle}>
                    <div style={{ display: 'grid', gap: '4px' }}>
                      <span style={summaryTextStyle}>
                        게시판 광고: 상단 {getExposureLabel(board.boardTopAd)} / 리스트 {getExposureLabel(board.boardListMiddleAd)}
                      </span>
                      <span style={summaryTextStyle}>
                        본문 광고: 상단 {getExposureLabel(board.postTopAd)} / 하단 {getExposureLabel(board.postBottomAd)}
                      </span>
                    </div>
                  </td>
                  <td style={tableCellStyle}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <Link href={`/admin/boards/${encodeURIComponent(board.pathSlug)}`} style={secondaryActionStyle}>
                        수정
                      </Link>
                      {board.depth < 3 ? (
                        <Link href={`/admin/boards/new?parentId=${board.id}`} style={secondaryActionStyle}>
                          하위 추가
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        disabled={isRowPending}
                        onClick={() => {
                          setPendingSlug(board.pathSlug);
                          void updateAdminBoardVisibility(board.pathSlug, !board.isActive)
                            .then((updatedBoard) => {
                              setBoards((currentBoards) => currentBoards.map((currentBoard) => (
                                currentBoard.pathSlug === updatedBoard.pathSlug ? updatedBoard : currentBoard
                              )));
                              setNotice(
                                `${updatedBoard.name} 게시판을 ${updatedBoard.isActive ? '복구' : '숨김'}했습니다.`,
                              );
                              setError(null);
                            })
                            .catch((caughtError: unknown) => {
                              setError(
                                caughtError instanceof Error
                                  ? caughtError.message
                                  : '게시판 상태 변경에 실패했습니다.',
                              );
                              setNotice(null);
                            })
                            .finally(() => {
                              setPendingSlug(null);
                            });
                        }}
                        style={{
                          ...primaryActionStyle,
                          cursor: isRowPending ? 'progress' : 'pointer',
                        }}
                      >
                        {isRowPending ? '처리 중...' : board.isActive ? '숨김' : '복구'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function orderBoardsForTree(boards: AdminBoard[]) {
  const childrenByParent = new Map<number | null, AdminBoard[]>();

  for (const board of boards) {
    const currentGroup = childrenByParent.get(board.parentId) ?? [];
    currentGroup.push(board);
    childrenByParent.set(board.parentId, currentGroup);
  }

  const ordered: AdminBoard[] = [];
  const visited = new Set<number>();

  function visit(parentId: number | null) {
    const children = childrenByParent.get(parentId) ?? [];

    for (const board of children) {
      if (visited.has(board.id)) {
        continue;
      }

      visited.add(board.id);
      ordered.push(board);
      visit(board.id);
    }
  }

  visit(null);

  for (const board of boards) {
    if (!visited.has(board.id)) {
      ordered.push(board);
    }
  }

  return ordered;
}

function getBoardStatusBadge(isActive: boolean) {
  if (isActive) {
    return { label: '활성', tone: 'success' as const };
  }

  return { label: '숨김', tone: 'warning' as const };
}

function getIdentityModeLabel(identityMode: AdminBoard['identityMode']) {
  if (identityMode === 'REAL_NAME') {
    return '실명';
  }

  if (identityMode === 'PUBLIC_ANONYMOUS') {
    return '익명';
  }

  return '닉네임';
}

function getAccessRuleLabel(rule: AdminBoard['readRule']) {
  if (rule === 'VERIFIED_MEMBER') {
    return '인증 회원';
  }

  return '전체 공개';
}

function getWriteRuleLabel(rule: AdminBoard['writeRule']) {
  if (rule === 'VERIFIED_MEMBER') {
    return '인증 회원';
  }

  return rule;
}

function getExposureLabel(enabled: boolean) {
  return enabled ? '노출' : '숨김';
}

const noticeStyle = {
  margin: 0,
  padding: '12px 14px',
  borderRadius: '14px',
  background: '#ecfdf5',
  color: '#166534',
  fontWeight: 700,
  fontSize: '13px',
};

const errorStyle = {
  margin: 0,
  padding: '12px 14px',
  borderRadius: '14px',
  background: '#fef2f2',
  color: '#b91c1c',
  fontWeight: 700,
  fontSize: '13px',
};

const tableHeadCellStyle = {
  padding: '14px 16px',
  textAlign: 'left' as const,
  fontSize: '12px',
  fontWeight: 800,
  color: '#475467',
};

const tableCellStyle = {
  padding: '14px 16px',
  verticalAlign: 'top' as const,
};

const subtleMetaStyle = {
  fontSize: '12px',
  color: '#667085',
};

const depthBadgeStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '3px 8px',
  borderRadius: '999px',
  background: '#eff6ff',
  color: '#1d4ed8',
  fontSize: '11px',
  fontWeight: 800,
};

const treeBranchStyle = {
  fontSize: '13px',
  color: '#94a3b8',
  fontWeight: 700,
};

const slugCodeStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '4px 8px',
  borderRadius: '10px',
  background: '#f8fafc',
  color: '#334155',
  fontSize: '12px',
  fontWeight: 700,
};

const pathCodeStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  width: 'fit-content',
  padding: '4px 8px',
  borderRadius: '10px',
  background: '#f8fafc',
  color: '#475467',
  fontSize: '12px',
  fontWeight: 600,
};

const summaryTextStyle = {
  fontSize: '13px',
  color: '#334155',
  lineHeight: 1.5,
};

const primaryActionStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '10px 12px',
  borderRadius: '12px',
  border: 0,
  background: '#0f172a',
  color: '#ffffff',
  fontSize: '13px',
  fontWeight: 700,
};

const secondaryActionStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '10px 12px',
  borderRadius: '12px',
  border: '1px solid rgba(15, 23, 42, 0.12)',
  background: '#ffffff',
  color: '#0f172a',
  fontSize: '13px',
  fontWeight: 700,
  textDecoration: 'none',
};
