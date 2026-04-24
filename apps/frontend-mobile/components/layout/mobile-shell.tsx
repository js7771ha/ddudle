import Link from 'next/link';
import type { ReactNode } from 'react';
import { SwitchToPcButton } from './switch-to-pc-button';

export function MobileShell({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateRows: 'auto 1fr',
        background:
          'radial-gradient(circle at top, rgba(37, 99, 235, 0.16), transparent 36%), #f3f5f8',
      }}
    >
      <header style={{ padding: '20px 16px 12px' }}>
        <div
          style={{
            display: 'grid',
            gap: '14px',
            padding: '18px 16px',
            borderRadius: '24px',
            background: '#ffffff',
            boxShadow: '0 16px 40px rgba(15, 23, 42, 0.08)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '20px', letterSpacing: '-0.03em' }}>떠들 모바일</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: '#667085' }}>public beta</span>
              <SwitchToPcButton />
            </div>
          </div>
          <nav aria-label="모바일 공개 네비게이션" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link href="/" style={linkStyle}>
              홈
            </Link>
            <Link href="/board/free" style={linkStyle}>
              게시판
            </Link>
            <Link href="/post/free-hot" style={linkStyle}>
              게시글
            </Link>
          </nav>
        </div>
      </header>

      <main style={{ padding: '0 16px 24px' }}>
        <div style={{ maxWidth: '640px', margin: '0 auto' }}>{children}</div>
      </main>
    </div>
  );
}

const linkStyle = {
  color: '#1d4ed8',
  fontWeight: 700,
  textDecoration: 'none',
} satisfies React.CSSProperties;
