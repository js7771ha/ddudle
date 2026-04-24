import { COOKIE_DOMAIN, SITE_DOMAINS } from './domains';

export const SITE_PREFERENCE_COOKIE_NAME = 'site_preference';
export const SITE_PREFERENCE_MAX_AGE = 60 * 60 * 24 * 30;

const MOBILE_USER_AGENT_PATTERN = /iphone|ipod|android.*mobile|windows phone/i;
const PC_HOST = new URL(SITE_DOMAINS.pc).hostname;
const MOBILE_HOST = new URL(SITE_DOMAINS.mobile).hostname;

export type SiteType = 'desktop' | 'mobile';

export function resolveCurrentSite(host: string): SiteType | null {
  const normalizedHost = host.split(':')[0]?.toLowerCase();

  if (normalizedHost === PC_HOST) {
    return 'desktop';
  }

  if (normalizedHost === MOBILE_HOST) {
    return 'mobile';
  }

  return null;
}

export function resolveTargetSite(input: {
  host: string;
  userAgent: string;
  preference: string;
}): SiteType {
  if (input.preference === 'desktop') {
    return 'desktop';
  }

  if (input.preference === 'mobile') {
    return 'mobile';
  }

  if (MOBILE_USER_AGENT_PATTERN.test(input.userAgent)) {
    return 'mobile';
  }

  if (input.userAgent.trim()) {
    return 'desktop';
  }

  return resolveCurrentSite(input.host) ?? 'desktop';
}

export function buildSitePreferenceCookieValue(targetSite: SiteType) {
  return [
    `${SITE_PREFERENCE_COOKIE_NAME}=${targetSite}`,
    `Domain=${COOKIE_DOMAIN}`,
    'Path=/',
    `Max-Age=${SITE_PREFERENCE_MAX_AGE}`,
    'Secure',
    'SameSite=Lax',
  ].join('; ');
}
