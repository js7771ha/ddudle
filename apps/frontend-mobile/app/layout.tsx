import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { MobileShell } from '../components/layout/mobile-shell';

export const metadata: Metadata = {
  title: '떠들 모바일',
  description: '떠들 모바일은 공개 피드와 회원, 관리자 진입점을 가볍게 제공하는 모바일 앱입니다.',
  applicationName: 'ddudle-mobile',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body data-platform="mobile" style={{ margin: 0, background: '#f3f5f8', color: '#101828' }}>
        <MobileShell>{children}</MobileShell>
      </body>
    </html>
  );
}
