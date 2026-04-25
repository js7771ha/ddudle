import { AdminBadge } from './admin-badge';
import type { AdminReport } from './admin-types';

type ReportTableProps = {
  rows: AdminReport[];
  emptyMessage: string;
};

export function ReportTable({ rows, emptyMessage }: ReportTableProps) {
  if (rows.length === 0) {
    return (
      <div
        data-report-empty-state="true"
        style={{
          display: 'grid',
          gap: '8px',
          placeItems: 'start',
          padding: '20px',
          borderRadius: '18px',
          border: '1px dashed rgba(15, 23, 42, 0.18)',
          background: '#f8fafc',
        }}
      >
        <strong style={{ fontSize: '16px', color: '#0f172a' }}>{emptyMessage}</strong>
        <p
          data-report-empty-caption="true"
          style={{ margin: 0, fontSize: '13px', lineHeight: 1.6, color: '#667085' }}
        >
          새 신고가 접수되면 최근 순으로 이 큐에 추가됩니다.
        </p>
      </div>
    );
  }

  return (
    <div
      data-report-table="true"
      style={{
        overflowX: 'auto',
        borderRadius: '18px',
        border: '1px solid rgba(15, 23, 42, 0.08)',
        background: '#ffffff',
      }}
    >
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '760px' }}>
        <thead style={{ background: '#f8fafc' }}>
          <tr>
            <th style={tableHeadCellStyle}>대상</th>
            <th style={tableHeadCellStyle}>대상 ID</th>
            <th style={tableHeadCellStyle}>사유</th>
            <th style={tableHeadCellStyle}>상태</th>
            <th style={tableHeadCellStyle}>접수 시각</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} style={{ borderTop: '1px solid rgba(15, 23, 42, 0.08)' }}>
              <td style={tableCellStyle}>
                <div style={{ display: 'grid', gap: '4px' }}>
                  <strong style={{ fontSize: '14px', color: '#0f172a' }}>{getTargetTypeLabel(row.targetType)}</strong>
                  <span style={subtleMetaStyle}>신고 ID {row.id}</span>
                </div>
              </td>
              <td style={tableCellStyle}>
                <code style={targetCodeStyle}>{row.targetId}</code>
              </td>
              <td style={tableCellStyle}>
                <span style={{ fontSize: '14px', color: '#0f172a', lineHeight: 1.5 }}>{row.reason}</span>
              </td>
              <td style={tableCellStyle}>
                <div data-report-status-badge="true">
                  <AdminBadge {...getReportStatusBadge(row.status)} />
                </div>
              </td>
              <td style={tableCellStyle}>
                <time dateTime={row.createdAt} style={subtleMetaStyle}>
                  {row.createdAt}
                </time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function getTargetTypeLabel(targetType: AdminReport['targetType']) {
  if (targetType === 'POST') {
    return '게시글';
  }

  if (targetType === 'COMMENT') {
    return '댓글';
  }

  return '회원';
}

function getReportStatusBadge(status: AdminReport['status']) {
  if (status === 'RESOLVED') {
    return { label: '조치 완료', tone: 'success' as const };
  }

  if (status === 'DISMISSED') {
    return { label: '기각', tone: 'default' as const };
  }

  return { label: '검토 대기', tone: 'warning' as const };
}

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

const targetCodeStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '4px 8px',
  borderRadius: '10px',
  background: '#f8fafc',
  color: '#334155',
  fontSize: '12px',
  fontWeight: 700,
};
