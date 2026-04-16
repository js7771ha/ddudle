import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteHeader } from '../components/site-header';

export const metadata: Metadata = {
  title: 'ddudle community',
  description: '검증 회원 기반 커뮤니티 플랫폼 떠들',
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="ko">
      <body>
        <SiteHeader canAccessAdmin={false} />
        {children}
      </body>
    </html>
  );
}
