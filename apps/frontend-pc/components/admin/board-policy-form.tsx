'use client';

import { useState, useTransition } from 'react';
import { getClientApiBaseUrl } from '../../lib/runtime-config';
import type { AdminBoard, IdentityMode } from './admin-types';

type BoardPolicyFormProps = {
  boards: AdminBoard[];
};

export function BoardPolicyForm({ boards: initialBoards }: BoardPolicyFormProps) {
  const [boards, setBoards] = useState(initialBoards);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div
      data-board-policy-panel="true"
      style={{
        display: 'grid',
        gap: '16px',
        padding: '20px',
        borderRadius: '18px',
        border: '1px solid rgba(15, 23, 42, 0.08)',
        background: '#f8fafc',
      }}
    >
      <div style={{ display: 'grid', gap: '8px' }}>
        <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          게시판별 기본 공개 정책과 광고 슬롯 노출 여부를 함께 저장합니다.
        </p>
        {notice ? <p style={{ margin: 0, color: '#166534', fontWeight: 700 }}>{notice}</p> : null}
        {error ? <p style={{ margin: 0, color: '#b91c1c', fontWeight: 700 }}>{error}</p> : null}
      </div>

      <div
        data-board-policy-table-wrap="true"
        style={{
          overflowX: 'auto',
          borderRadius: '16px',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          background: '#ffffff',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '960px' }}>
          <thead style={{ background: '#f8fafc' }}>
            <tr>
              <th style={tableHeadCellStyle}>게시판</th>
              <th style={tableHeadCellStyle}>정체성</th>
              <th style={tableHeadCellStyle}>읽기</th>
              <th style={tableHeadCellStyle}>쓰기</th>
              <th style={tableHeadCellStyle}>광고</th>
              <th style={tableHeadCellStyle}>저장</th>
            </tr>
          </thead>
          <tbody>
            {boards.map((board) => (
              <tr key={board.id} style={{ borderTop: '1px solid rgba(15, 23, 42, 0.08)' }}>
                <td style={boardCellStyle}>
                  <div style={{ display: 'grid', gap: '8px' }}>
                    <strong>{board.name}</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', color: '#475467' }}>
                      <span>{board.slug}</span>
                      <span>{board.isActive ? '활성' : '비활성'}</span>
                    </div>
                  </div>
                </td>
                <td colSpan={4} style={boardCellStyle}>
                  <form
                    data-board-policy-form="true"
                    style={{ display: 'grid', gap: '16px' }}
                    onSubmit={(event) => {
                      event.preventDefault();
                      const formData = new FormData(event.currentTarget);
                      const payload = {
                        identityMode: String(formData.get('identityMode')) as IdentityMode,
                        readRule: String(formData.get('readRule')),
                        writeRule: String(formData.get('writeRule')),
                        showTopAd: formData.get('showTopAd') === 'on',
                        showListMiddleAd: formData.get('showListMiddleAd') === 'on',
                        showBottomAd: formData.get('showBottomAd') === 'on',
                      };

                      setPendingSlug(board.slug);
                      startTransition(() => {
                        void updateBoardPolicy(board.slug, payload)
                          .then((updatedBoard) => {
                            setBoards((currentBoards) => currentBoards.map((currentBoard) => (
                              currentBoard.slug === updatedBoard.slug ? updatedBoard : currentBoard
                            )));
                            setNotice(`${updatedBoard.name} 정책을 저장했습니다.`);
                            setError(null);
                          })
                          .catch((caughtError: unknown) => {
                            setError(
                              caughtError instanceof Error
                                ? caughtError.message
                                : '게시판 정책 저장에 실패했습니다.',
                            );
                            setNotice(null);
                          })
                          .finally(() => {
                            setPendingSlug(null);
                          });
                      });
                    }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                        gap: '12px',
                      }}
                    >
                      <label style={controlLabelStyle}>
                        <span>작성자 표기</span>
                        <select
                          name="identityMode"
                          defaultValue={board.identityMode}
                          disabled={isPending && pendingSlug === board.slug}
                          style={selectStyle}
                        >
                          <option value="NICKNAME">닉네임</option>
                          <option value="REAL_NAME">실명</option>
                          <option value="PUBLIC_ANONYMOUS">익명</option>
                        </select>
                      </label>
                      <label style={controlLabelStyle}>
                        <span>읽기 권한</span>
                        <select
                          name="readRule"
                          defaultValue={board.readRule}
                          disabled={isPending && pendingSlug === board.slug}
                          style={selectStyle}
                        >
                          <option value="PUBLIC">전체 공개</option>
                          <option value="VERIFIED_MEMBER">인증 회원</option>
                        </select>
                      </label>
                      <label style={controlLabelStyle}>
                        <span>쓰기 권한</span>
                        <select
                          name="writeRule"
                          defaultValue={board.writeRule}
                          disabled={isPending && pendingSlug === board.slug}
                          style={selectStyle}
                        >
                          <option value="VERIFIED_MEMBER">인증 회원</option>
                        </select>
                      </label>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '12px',
                        padding: '12px 14px',
                        borderRadius: '14px',
                        background: '#f8fafc',
                      }}
                    >
                      <label style={checkboxLabelStyle}>
                        <input
                          type="checkbox"
                          name="showTopAd"
                          defaultChecked={board.showTopAd}
                          disabled={isPending && pendingSlug === board.slug}
                        />
                        상단 광고
                      </label>
                      <label style={checkboxLabelStyle}>
                        <input
                          type="checkbox"
                          name="showListMiddleAd"
                          defaultChecked={board.showListMiddleAd}
                          disabled={isPending && pendingSlug === board.slug}
                        />
                        목록 중간 광고
                      </label>
                      <label style={checkboxLabelStyle}>
                        <input
                          type="checkbox"
                          name="showBottomAd"
                          defaultChecked={board.showBottomAd}
                          disabled={isPending && pendingSlug === board.slug}
                        />
                        하단 광고
                      </label>
                    </div>
                  </form>
                </td>
                <td style={boardCellStyle}>
                  <button
                    type="submit"
                    formAction="#"
                    onClick={(event) => {
                      const form = event.currentTarget.closest('tr')?.querySelector('form');
                      form?.requestSubmit();
                    }}
                    disabled={isPending && pendingSlug === board.slug}
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      border: 0,
                      borderRadius: '12px',
                      background: '#0f172a',
                      color: '#ffffff',
                      fontWeight: 700,
                      cursor: isPending && pendingSlug === board.slug ? 'progress' : 'pointer',
                    }}
                  >
                    {isPending && pendingSlug === board.slug ? '저장 중...' : '저장'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const tableHeadCellStyle = {
  padding: '14px 16px',
  textAlign: 'left' as const,
  fontSize: '12px',
  fontWeight: 800,
  color: '#475467',
};

const boardCellStyle = {
  padding: '18px 16px',
  verticalAlign: 'top' as const,
};

const controlLabelStyle = {
  display: 'grid',
  gap: '8px',
  fontSize: '13px',
  fontWeight: 700,
  color: '#334155',
};

const selectStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '12px',
  border: '1px solid rgba(15, 23, 42, 0.12)',
  background: '#ffffff',
};

const checkboxLabelStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  fontWeight: 600,
  color: '#0f172a',
};

async function updateBoardPolicy(
  slug: string,
  payload: {
    identityMode: IdentityMode;
    readRule: string;
    writeRule: string;
    showTopAd: boolean;
    showListMiddleAd: boolean;
    showBottomAd: boolean;
  },
) {
  const response = await fetch(`${getApiBaseUrl()}/admin/boards/${slug}/policy`, {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`게시판 정책 저장 실패 (${response.status})`);
  }

  const data = await response.json() as { board: AdminBoard };

  return data.board;
}

function getApiBaseUrl() {
  return getClientApiBaseUrl();
}
