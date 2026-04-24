import type { Metadata } from 'next';
import Script from 'next/script';
import type { ReactNode } from 'react';
import {
  buildGaBootstrapScript,
  buildGaConfigScript,
  buildGaScriptUrl,
} from '@ddudle/shared-tracking/ga';
import { SiteHeader } from '../components/site-header';
import { AdBanner } from '../components/ad-banner';
import { SidebarRight } from '../components/sidebar-right';
import { getSessionUser } from '../lib/auth';
import { getPublicBoards } from '../lib/api';
import { hasAdminConsoleAccess } from '../components/admin/admin-nav';
import './globals.css';

export const metadata: Metadata = {
  title: '떠들 (ddudle) - 검증 회원 기반 커뮤니티',
  description: '디시인사이드 스타일의 고밀도 레이아웃과 현대적인 UX가 결합된 커뮤니티 플랫폼 떠들입니다.',
  applicationName: 'ddudle-pc',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  const [userResult, boardsResult] = await Promise.allSettled([
    getSessionUser(),
    getPublicBoards(),
  ]);

  const user = userResult.status === 'fulfilled' ? userResult.value : null;
  const boards = boardsResult.status === 'fulfilled' ? boardsResult.value : { items: [] };
  const canAccessAdmin = user ? hasAdminConsoleAccess(user.permissions) : false;

  return (
    <html lang="ko">
      <head>
        {gaMeasurementId ? (
          <>
            <Script async src={buildGaScriptUrl(gaMeasurementId)} strategy="afterInteractive" />
            <Script id="ga-bootstrap" strategy="afterInteractive">
              {buildGaBootstrapScript()}
            </Script>
            <Script id="ga-config-pc" strategy="afterInteractive">
              {buildGaConfigScript({
                measurementId: gaMeasurementId,
                appPlatform: 'pc',
                siteDomain: 'www',
              })}
            </Script>
          </>
        ) : null}
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3705823702826001"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      </head>
      <body data-platform="pc">
        <SiteHeader boards={boards.items} canAccessAdmin={canAccessAdmin} />
        
        {/* 글로벌 상단 광고 */}
        <div id="global-top-leaderboard-shell" style={{ maxWidth: '1600px', margin: '0 auto', padding: '12px 16px 0 16px' }}>
          <AdBanner type="top" slot="homeTop" />
        </div>

        <div className="app-container">
          {/* 1. 메인 콘텐츠 */}
          <main className="main-content">
            {children}
          </main>

          {/* 2. 우측 사이드바 */}
          <SidebarRight />
        </div>

        <footer style={{ 
          borderTop: '1px solid var(--border-color)', 
          background: 'var(--bg-main)', 
          padding: '60px 0', 
          marginTop: '60px' 
        }}>
          <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '0 24px', color: 'var(--text-sub)', fontSize: '13px' }}>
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
