type ReportTableProps = {
  rows: Array<{
    id: string;
    targetType: string;
    reason: string;
    status: string;
  }>;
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
          <th>사유</th>
          <th>상태</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <td>{row.targetType}</td>
            <td>{row.reason}</td>
            <td>{row.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
