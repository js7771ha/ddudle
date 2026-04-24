'use client';

import { buildSitePreferenceCookieValue } from '@ddudle/shared-config/site-switch';
import { SITE_DOMAINS } from '@ddudle/shared-config/domains';

export function SwitchToPcButton() {
  function handleClick() {
    document.cookie = buildSitePreferenceCookieValue('desktop');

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
