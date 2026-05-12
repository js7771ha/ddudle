import type { ReactNode } from 'react';

type AuthPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  showBrandPanel?: boolean;
  sideEyebrow?: string;
  sideTitle: string;
  sideDescription: string;
  sideItems: string[];
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthPageShell({
  eyebrow,
  title,
  description,
  showBrandPanel = true,
  sideEyebrow,
  sideTitle,
  sideDescription,
  sideItems,
  children,
  footer,
}: AuthPageShellProps) {
  return (
    <section data-auth-shell="true" style={{ display: 'grid', gap: '24px', margin: '24px 0' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))',
          overflow: 'hidden',
          borderRadius: '24px',
          border: '1px solid rgba(148, 163, 184, 0.18)',
          boxShadow: '0 24px 54px rgba(15, 23, 42, 0.12)',
          background: '#ffffff',
        }}
      >
        {showBrandPanel ? (
          <div
            data-auth-shell-panel="brand"
            style={{
              display: 'grid',
              gap: '16px',
              padding: '28px',
              background: 'linear-gradient(160deg, #0f172a, #1d4ed8)',
              color: '#f8fafc',
            }}
          >
            {sideEyebrow ? (
              <p style={{ margin: 0, fontSize: '12px', fontWeight: 800, color: '#bfdbfe' }}>{sideEyebrow}</p>
            ) : null}
            <h2 style={{ margin: 0, fontSize: '32px', lineHeight: 1.05, letterSpacing: '-0.04em' }}>{sideTitle}</h2>
            <p style={{ margin: 0, color: '#dbeafe', fontSize: '14px', lineHeight: 1.7 }}>{sideDescription}</p>
            <div style={{ display: 'grid', gap: '10px' }}>
              {sideItems.map((item) => (
                <div
                  key={item}
                  style={{
                    minHeight: '48px',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 14px',
                    borderRadius: '14px',
                    border: '1px solid rgba(255,255,255,0.14)',
                    background: 'rgba(255,255,255,0.08)',
                  }}
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <div
          data-auth-shell-panel="form"
          style={{
            display: 'grid',
            gap: '18px',
            padding: '28px',
            background: '#ffffff',
          }}
        >
          <div style={{ display: 'grid', gap: '6px' }}>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--primary)', fontWeight: 800 }}>{eyebrow}</p>
            <h1 style={{ margin: 0, fontSize: '28px', letterSpacing: '-0.03em' }}>{title}</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.7 }}>{description}</p>
          </div>
          {children}
          {footer}
        </div>
      </div>
    </section>
  );
}
