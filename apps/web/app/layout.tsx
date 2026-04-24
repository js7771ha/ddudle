import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { SiteHeader } from '../components/site-header';
import { AdSlot } from '../components/ad-slot';
import { getSessionUser } from '../lib/auth';
import { getPublicBoards } from '../lib/api';
import { hasAdminConsoleAccess } from '../components/admin/admin-nav';
import './globals.css';

export const metadata: Metadata = {
  title: '떠들 (ddudle) - 검증 회원 기반 커뮤니티',
  description: '누구나 읽고, 검증된 회원이 책임 있게 참여하는 커뮤니티 플랫폼 떠들입니다.',
};

type RootLayoutProps = {
  children: ReactNode;
};

export default async function RootLayout({ children }: RootLayoutProps) {
  const user = await getSessionUser();
  const boards = await getPublicBoards();
  const canAccessAdmin = user ? hasAdminConsoleAccess(user.permissions) : false;

  return (
    <html lang="ko">
      <body>
        <SiteHeader canAccessAdmin={canAccessAdmin} />
        
        <div style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)', padding: '12px 0' }}>
          <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '0 16px' }}>
            <div className="ad-label">ADVERTISEMENT</div>
            <AdSlot enabled={true} slotId="top-leaderboard" />
          </div>
        </div>

        <div className="app-container">
          {/* 좌측: 게시판 카테고리 */}
          <aside className="left-sidebar sticky-aside">
            <div className="sidebar-widget">
              <h3>게시판 목록</h3>
              <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                <Link href="/" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--primary)' }}>🏠 홈</Link>
                {boards.items.map(board => (
                  <Link 
                    key={board.slug} 
                    href={`/boards/${board.slug}`}
                    style={{ fontSize: '14px', padding: '4px 0' }}
                  >
                    # {board.name}
                  </Link>
                ))}
              </nav>
            </div>
            
            <div className="sidebar-widget">
              <h3>커뮤니티</h3>
              <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px', fontSize: '14px' }}>
                <Link href="/search">🔍 전체 검색</Link>
                <Link href="/mypage">👤 마이페이지</Link>
              </nav>
            </div>
          </aside>

          {/* 중앙: 메인 콘텐츠 */}
          <main className="content-area">
            {children}
          </main>

          {/* 우측: 광고 및 인기글 */}
          <aside className="right-sidebar sticky-aside">
            <div className="ad-container">
              <div className="ad-label">SPONSORED</div>
              <AdSlot enabled={true} slotId="right-sidebar-top" />
            </div>

            <div className="sidebar-widget">
              <h3>실시간 인기글</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[1, 2, 3, 4, 5].map(i => (
                  <li key={i} style={{ display: 'flex', gap: '8px', fontSize: '13px', alignItems: 'flex-start' }}>
                    <span style={{ fontWeight: 800, color: 'var(--primary)', minWidth: '18px' }}>{i}</span>
                    <Link href="#" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      실시간 인기 게시글 예시 제목입니다 {i}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="ad-container" style={{ position: 'sticky', top: '16px' }}>
              <div className="ad-label">ADVERTISEMENT</div>
              <AdSlot enabled={true} slotId="right-sidebar-sticky" />
            </div>
          </aside>
        </div>

        <footer className="footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--card)', padding: '40px 0', marginTop: '40px' }}>
          <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '0 16px', color: 'var(--muted-foreground)', fontSize: '14px' }}>
            <div style={{ fontWeight: 800, color: 'var(--primary)', marginBottom: '12px', fontSize: '18px' }}>떠들</div>
            <p>&copy; 2026 ddudle community platform. All rights reserved.</p>
            <div style={{ display: 'flex', gap: '16px', marginTop: '12px' }}>
              <Link href="#">이용약관</Link>
              <Link href="#">개인정보처리방침</Link>
              <Link href="#">청소년보호정책</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
