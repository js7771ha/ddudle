'use client';

import { COOKIE_DOMAIN, SITE_DOMAINS } from '@ddudle/shared-config/domains';

const SITE_PREFERENCE_COOKIE_NAME = 'site_preference';
const SITE_PREFERENCE_MAX_AGE = 60 * 60 * 24 * 30;

export function SwitchToPcButton() {
  function handleClick() {
    document.cookie = [
      `${SITE_PREFERENCE_COOKIE_NAME}=desktop`,
      `Domain=${COOKIE_DOMAIN}`,
      'Path=/',
      `Max-Age=${SITE_PREFERENCE_MAX_AGE}`,
      'Secure',
      'SameSite=Lax',
    ].join('; ');

    window.location.href = `${SITE_DOMAINS.pc}${window.location.pathname}${window.location.search}`;
  }

  return (
    <button onClick={handleClick} style={buttonStyle} type="button">
      PC 보기
    </button>
  );
}

const buttonStyle = {
  padding: '8px 12px',
  borderRadius: '999px',
  border: '1px solid #cbd5e1',
  background: '#eff6ff',
  color: '#1d4ed8',
  fontSize: '12px',
  fontWeight: 800,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
} satisfies React.CSSProperties;
