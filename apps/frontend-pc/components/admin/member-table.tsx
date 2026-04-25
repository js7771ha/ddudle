'use client';

import { AdminBadge } from './admin-badge';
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
    <div style={{ display: 'grid', gap: '16px' }}>
      {notice ? <p style={{ margin: 0, color: '#166534', fontWeight: 700 }}>{notice}</p> : null}
      {error ? <p style={{ margin: 0, color: '#b91c1c', fontWeight: 700 }}>{error}</p> : null}
      <div
        data-member-table="true"
        style={{
          overflowX: 'auto',
          borderRadius: '18px',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          background: '#ffffff',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '920px' }}>
          <thead style={{ background: '#f8fafc' }}>
            <tr>
              <th style={tableHeadCellStyle}>닉네임</th>
              <th style={tableHeadCellStyle}>이메일</th>
              <th style={tableHeadCellStyle}>상태</th>
              <th style={tableHeadCellStyle}>권한</th>
              <th style={tableHeadCellStyle}>저장</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} style={{ borderTop: '1px solid rgba(15, 23, 42, 0.08)' }}>
                <td style={cellStyle}>{member.nickname}</td>
                <td style={cellStyle}>{member.email}</td>
                <td style={cellStyle}>
                  <div style={{ display: 'grid', gap: '10px' }}>
                    <AdminBadge
                      label={
                        member.status === 'ACTIVE'
                          ? '활동 중'
                          : member.status === 'SUSPENDED'
                            ? '정지'
                            : '인증 대기'
                      }
                      tone={
                        member.status === 'ACTIVE'
                          ? 'success'
                          : member.status === 'SUSPENDED'
                            ? 'danger'
                            : 'warning'
                      }
                    />
                    <span data-member-status-badge="true" style={{ display: 'none' }} />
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
                        style={selectStyle}
                      >
                        <option value="PENDING_VERIFICATION">인증 대기</option>
                        <option value="ACTIVE">활동 중</option>
                        <option value="SUSPENDED">정지</option>
                      </select>
                    </label>
                  </div>
                </td>
                <td style={cellStyle}>
                  {member.permissions.length > 0 ? member.permissions.join(', ') : '권한 없음'}
                </td>
                <td style={cellStyle}>
                  {isPending && pendingMemberId === member.id ? '저장 중...' : '자동 저장'}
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

const cellStyle = {
  padding: '16px',
  verticalAlign: 'top' as const,
};

const selectStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '12px',
  border: '1px solid rgba(15, 23, 42, 0.12)',
  background: '#ffffff',
};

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
