'use client';

import { useState, useTransition } from 'react';
import { getClientApiBaseUrl } from '../../lib/runtime-config';
import type { AdminMember, MemberStatus } from './admin-types';

type MemberTableProps = {
  members: AdminMember[];
};

export function MemberTable({ members: initialMembers }: MemberTableProps) {
  const [members, setMembers] = useState(initialMembers);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingMemberId, setPendingMemberId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div>
      {notice ? <p>{notice}</p> : null}
      {error ? <p>{error}</p> : null}
      <table>
        <thead>
          <tr>
            <th>닉네임</th>
            <th>이메일</th>
            <th>상태</th>
            <th>권한</th>
            <th>저장</th>
          </tr>
        </thead>
        <tbody>
          {members.map((member) => (
            <tr key={member.id}>
              <td>{member.nickname}</td>
              <td>{member.email}</td>
              <td>
                <label>
                  <span className="sr-only">{member.nickname} 상태</span>
                  <select
                    defaultValue={member.status}
                    disabled={isPending && pendingMemberId === member.id}
                    onChange={(event) => {
                      const nextStatus = event.target.value as MemberStatus;
                      setPendingMemberId(member.id);
                      startTransition(() => {
                        void updateMemberStatus(member.id, nextStatus)
                          .then((updatedMember) => {
                            setMembers((currentMembers) => currentMembers.map((currentMember) => (
                              currentMember.id === updatedMember.id ? updatedMember : currentMember
                            )));
                            setNotice(`${updatedMember.nickname} 상태를 저장했습니다.`);
                            setError(null);
                          })
                          .catch((caughtError: unknown) => {
                            setError(
                              caughtError instanceof Error
                                ? caughtError.message
                                : '회원 상태 저장에 실패했습니다.',
                            );
                            setNotice(null);
                          })
                          .finally(() => {
                            setPendingMemberId(null);
                          });
                      });
                    }}
                  >
                    <option value="PENDING_VERIFICATION">인증 대기</option>
                    <option value="ACTIVE">활동 중</option>
                    <option value="SUSPENDED">정지</option>
                  </select>
                </label>
              </td>
              <td>{member.permissions.length > 0 ? member.permissions.join(', ') : '권한 없음'}</td>
              <td>{isPending && pendingMemberId === member.id ? '저장 중...' : '자동 저장'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function updateMemberStatus(memberId: string, status: MemberStatus) {
  const response = await fetch(`${getApiBaseUrl()}/admin/members/${memberId}/status`, {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    throw new Error(`회원 상태 저장 실패 (${response.status})`);
  }

  const data = await response.json() as { member: AdminMember };

  return data.member;
}

function getApiBaseUrl() {
  return getClientApiBaseUrl();
}
