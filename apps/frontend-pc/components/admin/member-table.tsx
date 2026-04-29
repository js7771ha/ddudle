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
  const [pendingMemberId, setPendingMemberId] = useState<AdminMember['id'] | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div data-member-table="true" style={{ display: 'grid', gap: '14px' }}>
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
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '920px' }}>
          <thead style={{ background: '#f8fafc' }}>
            <tr>
              <th style={tableHeadCellStyle}>회원</th>
              <th style={tableHeadCellStyle}>이메일</th>
              <th style={tableHeadCellStyle}>상태</th>
              <th style={tableHeadCellStyle}>운영 권한</th>
              <th style={tableHeadCellStyle}>저장 상태</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} style={{ borderTop: '1px solid rgba(15, 23, 42, 0.08)' }}>
                <td style={tableCellStyle}>
                  <div style={{ display: 'grid', gap: '4px' }}>
                    <strong style={{ fontSize: '14px', color: '#0f172a' }}>{member.nickname}</strong>
                    <span style={subtleMetaStyle}>ID {member.id}</span>
                  </div>
                </td>
                <td style={tableCellStyle}>
                  <div style={{ display: 'grid', gap: '4px' }}>
                    <span style={{ fontSize: '14px', color: '#0f172a' }}>{member.email}</span>
                    <span style={subtleMetaStyle}>
                      {member.emailVerifiedAt ? '이메일 인증 완료' : '이메일 인증 대기'}
                    </span>
                  </div>
                </td>
                <td style={tableCellStyle}>
                  <div style={{ display: 'grid', gap: '10px' }}>
                    <div data-member-status-badge="true">
                      <AdminBadge {...getMemberStatusBadge(member.status)} />
                    </div>
                    <label style={{ display: 'grid', gap: '6px' }}>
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
                <td style={tableCellStyle}>
                  {member.permissions.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {member.permissions.map((permission) => (
                        <span key={permission} style={permissionPillStyle}>{permission}</span>
                      ))}
                    </div>
                  ) : (
                    <span style={subtleMetaStyle}>권한 없음</span>
                  )}
                </td>
                <td style={tableCellStyle}>
                  <span style={subtleMetaStyle}>
                    {isPending && pendingMemberId === member.id ? '저장 중...' : '자동 저장'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function getMemberStatusBadge(status: MemberStatus) {
  if (status === 'ACTIVE') {
    return { label: '활동 중', tone: 'success' as const };
  }

  if (status === 'SUSPENDED') {
    return { label: '정지', tone: 'danger' as const };
  }

  return { label: '인증 대기', tone: 'warning' as const };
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

const permissionPillStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '4px 8px',
  borderRadius: '999px',
  background: '#f8fafc',
  border: '1px solid rgba(15, 23, 42, 0.08)',
  fontSize: '12px',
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

async function updateMemberStatus(memberId: AdminMember['id'], status: MemberStatus) {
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
