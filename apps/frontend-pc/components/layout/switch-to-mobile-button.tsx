'use client';

import { buildSitePreferenceCookieValue } from '@ddudle/shared-config/site-switch';
import { SITE_DOMAINS } from '@ddudle/shared-config/domains';

export function SwitchToMobileButton() {
  function handleClick() {
    document.cookie = buildSitePreferenceCookieValue('mobile');

    window.location.href = `${SITE_DOMAINS.mobile}${window.location.pathname}${window.location.search}`;
  }

  return (
    <button onClick={handleClick} style={buttonStyle} type="button">
      모바일 보기
    </button>
  );
}

const buttonStyle = {
  padding: '8px 12px',
  borderRadius: '999px',
  border: '1px solid rgba(255,255,255,0.35)',
  background: 'rgba(255,255,255,0.12)',
  color: '#ffffff',
  fontSize: '12px',
  fontWeight: 800,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
} satisfies React.CSSProperties;
