import React from 'react';

type AdType = 'top' | 'sidebar' | 'inline' | 'content';

interface AdBannerProps {
  type: AdType;
  id: string;
  className?: string;
  scriptHtml?: string;
}

export function AdBanner({ type, id, className = '', scriptHtml }: AdBannerProps) {
  const typeStyles: Record<AdType, React.CSSProperties> = {
    top: { width: '100%', height: '90px', marginBottom: '20px' },
    sidebar: { width: '100%', minHeight: '250px' },
    inline: { width: '100%', height: '80px' },
    content: { width: '100%', minHeight: '150px', margin: '24px 0' },
  };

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

      {scriptHtml ? (
        <div 
          dangerouslySetInnerHTML={{ __html: scriptHtml }} 
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <div style={{ color: 'var(--text-secondary)', fontSize: '12px', textAlign: 'center' }}>
          <div style={{ fontWeight: 700, marginBottom: '2px', color: 'var(--text-primary)' }}>{id}</div>
          <div>Advertisement Slot</div>
        </div>
      )}
    </div>
  );
}

