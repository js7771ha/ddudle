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
    <div>
      {notice ? <p>{notice}</p> : null}
      {error ? <p>{error}</p> : null}
      <table>
        <thead>
          <tr>
            <th>게시판</th>
            <th>정체성</th>
            <th>읽기</th>
            <th>쓰기</th>
            <th>광고</th>
            <th>저장</th>
          </tr>
        </thead>
        <tbody>
          {boards.map((board) => (
            <tr key={board.id}>
              <td>
                <strong>{board.name}</strong>
                <div>
                  <span>{board.slug}</span>
                  <span>{board.isActive ? '활성' : '비활성'}</span>
                </div>
              </td>
              <td colSpan={4}>
                <form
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
                  <div>
                    <label>
                      작성자 표기
                      <select
                        name="identityMode"
                        defaultValue={board.identityMode}
                        disabled={isPending && pendingSlug === board.slug}
                      >
                        <option value="NICKNAME">닉네임</option>
                        <option value="REAL_NAME">실명</option>
                        <option value="PUBLIC_ANONYMOUS">익명</option>
                      </select>
                    </label>
                    <label>
                      읽기 권한
                      <select
                        name="readRule"
                        defaultValue={board.readRule}
                        disabled={isPending && pendingSlug === board.slug}
                      >
                        <option value="PUBLIC">전체 공개</option>
                        <option value="VERIFIED_MEMBER">인증 회원</option>
                      </select>
                    </label>
                    <label>
                      쓰기 권한
                      <select
                        name="writeRule"
                        defaultValue={board.writeRule}
                        disabled={isPending && pendingSlug === board.slug}
                      >
                        <option value="VERIFIED_MEMBER">인증 회원</option>
                      </select>
                    </label>
                  </div>
                  <div>
                    <label>
                      <input
                        type="checkbox"
                        name="showTopAd"
                        defaultChecked={board.showTopAd}
                        disabled={isPending && pendingSlug === board.slug}
                      />
                      상단 광고
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        name="showListMiddleAd"
                        defaultChecked={board.showListMiddleAd}
                        disabled={isPending && pendingSlug === board.slug}
                      />
                      목록 중간 광고
                    </label>
                    <label>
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
              <td>
                <button
                  type="submit"
                  formAction="#"
                  onClick={(event) => {
                    const form = event.currentTarget.closest('tr')?.querySelector('form');
                    form?.requestSubmit();
                  }}
                  disabled={isPending && pendingSlug === board.slug}
                >
                  {isPending && pendingSlug === board.slug ? '저장 중...' : '저장'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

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
