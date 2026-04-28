import React from 'react';
import Script from 'next/script';
import { AD_SLOTS, type PcAdSlot } from '@ddudle/shared-config/ads';

type AdType = 'top' | 'sidebar' | 'inline' | 'content';

interface AdBannerProps {
  type: AdType;
  slot: PcAdSlot | string;
  className?: string;
  scriptHtml?: string;
}

const ADSENSE_SLOT_BY_POLICY: Partial<Record<PcAdSlot, string>> = {
  homeTop: '7673276385',
  sidebarLeft: '9158582592',
  sidebarPrimary: '7738175470',
  sidebarSticky: '2252287101',
};

export function AdBanner({ type, slot, className = '', scriptHtml }: AdBannerProps) {
  const typeStyles: Record<AdType, React.CSSProperties> = {
    top: { width: '100%', height: '90px', marginBottom: '20px' },
    sidebar: { width: '100%', minHeight: '250px' },
    inline: { width: '100%', height: '80px' },
    content: { width: '100%', minHeight: '150px', margin: '24px 0' },
  };
  const slotId = AD_SLOTS.pc[slot as PcAdSlot] ?? slot;
  const adsenseSlot = ADSENSE_SLOT_BY_POLICY[slot as PcAdSlot];

  return (
    <div
      className={`ad-banner-container ad-${type} ${className}`}
      style={{
        ...typeStyles[type],
        backgroundColor: 'var(--bg-sub)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{
        position: 'absolute',
        top: '6px',
        left: '6px',
        fontSize: '10px',
        fontWeight: 800,
        color: 'var(--text-muted)',
        backgroundColor: 'var(--border)',
        padding: '1px 4px',
        borderRadius: '2px'
      }}>
        {type === 'inline' ? 'SPONSORED' : 'AD'}
      </div>

      {(type === 'top' || type === 'sidebar') && adsenseSlot ? (
        <>
          <ins
            className="adsbygoogle"
            style={{
              display: 'block',
              width: '100%',
              minHeight: type === 'top' ? '90px' : '250px',
            }}
            data-ad-client="ca-pub-3705823702826001"
            data-ad-slot={adsenseSlot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
          <Script id={`adsense-${slotId}`} strategy="afterInteractive">
            {`(adsbygoogle = window.adsbygoogle || []).push({});`}
          </Script>
        </>
      ) : scriptHtml ? (
        <div 
          dangerouslySetInnerHTML={{ __html: scriptHtml }} 
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <div style={{ color: 'var(--text-secondary)', fontSize: '12px', textAlign: 'center' }}>
          <div style={{ fontWeight: 700, marginBottom: '2px', color: 'var(--text-primary)' }}>{slotId}</div>
          <div>Advertisement Slot</div>
        </div>
      )}
    </div>
  );
}
