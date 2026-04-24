import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { MobileShell } from '../components/layout/mobile-shell';

export const metadata: Metadata = {
  title: '떠들 모바일',
  description: '모바일에서 빠르게 읽고 살펴보는 떠들 공개 피드입니다.',
  applicationName: 'ddudle-mobile',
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
