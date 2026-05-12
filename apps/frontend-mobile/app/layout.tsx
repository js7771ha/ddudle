import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import type { ReactNode } from 'react';
import {
  buildGaBootstrapScript,
  buildGaConfigScript,
  buildGaScriptUrl,
} from '@ddudle/shared-tracking/ga';
import { MobileAdSlot } from '../components/ads/mobile-ad-slot';
import { MobileShell } from '../components/layout/mobile-shell';
import { getSessionUser } from '../lib/auth';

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
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  const user = await getSessionUser();

  return (
    <html lang="ko">
      <head>
        {gaMeasurementId ? (
          <>
            <Script async src={buildGaScriptUrl(gaMeasurementId)} strategy="afterInteractive" />
            <Script id="ga-bootstrap" strategy="afterInteractive">
              {buildGaBootstrapScript()}
            </Script>
            <Script id="ga-config-mobile" strategy="afterInteractive">
              {buildGaConfigScript({
                measurementId: gaMeasurementId,
                appPlatform: 'mobile',
                siteDomain: 'm',
              })}
            </Script>
          </>
        ) : null}
      </head>
      <body data-platform="mobile" style={{ margin: 0, background: '#f3f5f8', color: '#101828' }}>
        <MobileShell user={user}>{children}</MobileShell>
        <div style={{ padding: '0 16px 24px' }}>
          <div style={{ maxWidth: '640px', margin: '0 auto' }}>
            <MobileAdSlot slot="listInline" />
          </div>
        </div>
      </body>
    </html>
  );
}
