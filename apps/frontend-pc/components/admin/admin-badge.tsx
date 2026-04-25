type AdminBadgeTone = 'default' | 'success' | 'warning' | 'danger';

const badgeToneStyle = {
  default: { background: '#eef2ff', color: '#3730a3' },
  success: { background: '#ecfdf5', color: '#047857' },
  warning: { background: '#fffbeb', color: '#b45309' },
  danger: { background: '#fef2f2', color: '#b91c1c' },
} as const;

export function AdminBadge({ label, tone = 'default' }: { label: string; tone?: AdminBadgeTone }) {
  return (
    <span
      data-admin-badge="true"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 10px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: 800,
        ...badgeToneStyle[tone],
      }}
    >
      {label}
    </span>
  );
}
