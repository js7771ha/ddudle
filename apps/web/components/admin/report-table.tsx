import type { AdminReport } from './admin-types';

type ReportTableProps = {
  rows: AdminReport[];
  emptyMessage: string;
};

export function ReportTable({ rows, emptyMessage }: ReportTableProps) {
  if (rows.length === 0) {
    return <p>{emptyMessage}</p>;
  }

  return (
    <table>
      <thead>
        <tr>
          <th>대상</th>
          <th>대상 ID</th>
          <th>사유</th>
          <th>상태</th>
          <th>접수 시각</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <td>{row.targetType}</td>
            <td>{row.targetId}</td>
            <td>{row.reason}</td>
            <td>{row.status}</td>
            <td>{row.createdAt}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
