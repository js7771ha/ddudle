import type { ReactNode } from 'react';

type AdminPageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
};

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: AdminPageHeaderProps) {
  return (
    <header
      data-admin-page-header="true"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: '24px',
      }}
    >
      <div style={{ display: 'grid', gap: '8px' }}>
        <p style={{ margin: 0, fontSize: '12px', fontWeight: 800, color: 'var(--primary)' }}>
          {eyebrow}
        </p>
        <h1 style={{ margin: 0, fontSize: '32px', letterSpacing: '-0.03em' }}>{title}</h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{description}</p>
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}
