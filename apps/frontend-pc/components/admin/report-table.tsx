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
          padding: '24px',
          borderRadius: '16px',
          background: '#f8fafc',
          color: '#475467',
        }}
      >
        <p data-report-empty-caption="true" style={{ margin: 0 }}>
          {emptyMessage}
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
              <td style={cellStyle}>{row.targetType}</td>
              <td style={cellStyle}>{row.targetId}</td>
              <td style={cellStyle}>{row.reason}</td>
              <td style={cellStyle}>
                <span data-report-status-badge="true" style={{ display: 'none' }} />
                <AdminBadge
                  label={row.status}
                  tone={
                    row.status === 'OPEN'
                      ? 'warning'
                      : row.status === 'RESOLVED'
                        ? 'success'
                        : 'default'
                  }
                />
              </td>
              <td style={cellStyle}>{row.createdAt}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
