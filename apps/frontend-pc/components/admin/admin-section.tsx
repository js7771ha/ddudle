import type { ReactNode } from 'react';

type AdminSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

export function AdminSection({ title, description, children }: AdminSectionProps) {
  return (
    <section
      data-admin-section="true"
      style={{
        background: '#ffffff',
        border: '1px solid rgba(15, 23, 42, 0.08)',
        borderRadius: '20px',
        padding: '24px',
        boxShadow: '0 18px 40px rgba(15, 23, 42, 0.06)',
      }}
    >
      <div style={{ display: 'grid', gap: '6px', marginBottom: '18px' }}>
        <h2 style={{ margin: 0, fontSize: '20px' }}>{title}</h2>
        {description ? (
          <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
