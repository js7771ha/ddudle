import Link from 'next/link';
import type { ReactNode } from 'react';
import { AdminNav } from './admin-nav';

type AdminShellProps = {
  permissions: string[];
  children: ReactNode;
  currentPath?: string;
};

export function AdminShell({ permissions, children, currentPath }: AdminShellProps) {
  return (
    <main
      data-admin-shell=""
      style={{
        minHeight: '100vh',
        padding: '2rem',
        background: 'linear-gradient(180deg, #eef4ff 0%, #f7f9fc 24%, #f9fafb 100%)',
      }}
    >
      <header
        style={{
          maxWidth: '1200px',
          margin: '0 auto 1.5rem',
        }}
      >
        <p
          style={{
            margin: 0,
            color: 'var(--text-secondary)',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <Link href="/">공개 서비스로 돌아가기</Link>
        </p>
        <h1
          style={{
            margin: '0.75rem 0 0.5rem',
            fontSize: '2rem',
            lineHeight: 1.1,
          }}
        >
          운영 콘솔
        </h1>
        <p
          style={{
            margin: 0,
            color: 'var(--text-secondary)',
            fontSize: '0.95rem',
          }}
        >
          운영 권한이 있는 모듈만 노출됩니다.
        </p>
      </header>
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '280px minmax(0, 1fr)',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        <aside
          data-admin-sidebar=""
          style={{
            position: 'sticky',
            top: '1.5rem',
            padding: '1.25rem',
            borderRadius: '1.5rem',
            border: '1px solid rgba(148, 163, 184, 0.22)',
            background: 'rgba(255, 255, 255, 0.88)',
            boxShadow: '0 18px 36px rgba(15, 23, 42, 0.08)',
            backdropFilter: 'blur(14px)',
          }}
        >
          <p
            style={{
              margin: '0 0 0.75rem',
              color: 'var(--text-secondary)',
              fontSize: '0.8rem',
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            운영 메뉴
          </p>
          <AdminNav permissions={permissions} currentPath={currentPath} />
        </aside>
        <section
          data-admin-content=""
          style={{
            minHeight: '480px',
            padding: '1.75rem',
            borderRadius: '1.75rem',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            background: 'rgba(255, 255, 255, 0.94)',
            boxShadow: '0 20px 40px rgba(15, 23, 42, 0.08)',
          }}
        >
          {children}
        </section>
      </div>
    </main>
  );
}
