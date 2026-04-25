type AdminStatCardProps = {
  label: string;
  value: string;
  tone?: 'default' | 'success' | 'warning';
};

const toneStyles = {
  default: { background: '#ffffff', borderColor: 'rgba(15, 23, 42, 0.08)' },
  success: { background: '#ecfdf5', borderColor: '#86efac' },
  warning: { background: '#fffbeb', borderColor: '#fcd34d' },
} as const;

export function AdminStatCard({ label, value, tone = 'default' }: AdminStatCardProps) {
  return (
    <div
      style={{
        padding: '20px',
        borderRadius: '18px',
        border: `1px solid ${toneStyles[tone].borderColor}`,
        background: toneStyles[tone].background,
      }}
    >
      <p style={{ margin: 0, fontSize: '12px', color: '#475467', fontWeight: 700 }}>{label}</p>
      <strong style={{ display: 'block', marginTop: '8px', fontSize: '28px' }}>{value}</strong>
    </div>
  );
}
