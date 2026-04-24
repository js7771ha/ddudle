import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteHeader } from '../components/site-header';
import { AdBanner } from '../components/ad-banner';
import { SidebarLeft } from '../components/sidebar-left';
import { SidebarRight } from '../components/sidebar-right';
import { getSessionUser } from '../lib/auth';
import { getPublicBoards } from '../lib/api';
import { hasAdminConsoleAccess } from '../components/admin/admin-nav';
import './globals.css';

export const metadata: Metadata = {
  title: '떠들 (ddudle) - 검증 회원 기반 커뮤니티',
  description: '디시인사이드 스타일의 고밀도 레이아웃과 현대적인 UX가 결합된 커뮤니티 플랫폼 떠들입니다.',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  const boards = await getPublicBoards();
  const canAccessAdmin = user ? hasAdminConsoleAccess(user.permissions) : false;

  return (
    <html lang="ko">
      <body>
        <SiteHeader canAccessAdmin={canAccessAdmin} />
        
        {/* 글로벌 상단 광고 */}
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '12px 16px 0 16px' }}>
          <AdBanner type="top" id="global-top-leaderboard" />
        </div>

        <div className="app-container">
          {/* 1. 좌측 사이드바 */}
          <SidebarLeft boards={boards.items} />

          {/* 2. 메인 콘텐츠 */}
          <main className="main-content">
            {children}
          </main>

          {/* 3. 우측 사이드바 */}
          <SidebarRight />
        </div>

        <footer style={{ 
          borderTop: '1px solid var(--border-color)', 
          background: 'var(--bg-main)', 
          padding: '50px 0', 
          marginTop: '60px' 
        }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 16px', color: 'var(--text-sub)', fontSize: '12px' }}>
            <div style={{ fontWeight: 900, color: 'var(--dc-blue)', marginBottom: '12px', fontSize: '20px', letterSpacing: '-1px' }}>
              떠들 (ddudle)
            </div>
            <p style={{ marginBottom: '4px' }}>&copy; 2026 ddudle community. All rights reserved.</p>
            <p>광고 문의 | 이용 약관 | 개인정보 처리방침 | 청소년 보호 정책</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
