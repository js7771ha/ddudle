'use client';

import { COOKIE_DOMAIN, SITE_DOMAINS } from '@ddudle/shared-config/domains';

const SITE_PREFERENCE_COOKIE_NAME = 'site_preference';
const SITE_PREFERENCE_MAX_AGE = 60 * 60 * 24 * 30;

export function SwitchToMobileButton() {
  function handleClick() {
    document.cookie = [
      `${SITE_PREFERENCE_COOKIE_NAME}=mobile`,
      `Domain=${COOKIE_DOMAIN}`,
      'Path=/',
      `Max-Age=${SITE_PREFERENCE_MAX_AGE}`,
      'Secure',
      'SameSite=Lax',
    ].join('; ');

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
