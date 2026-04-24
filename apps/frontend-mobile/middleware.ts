import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { SITE_DOMAINS } from '@ddudle/shared-config/domains';

const SITE_PREFERENCE_COOKIE_NAME = 'site_preference';
const MOBILE_USER_AGENT_PATTERN = /iphone|ipod|android.*mobile|windows phone/i;
const PC_HOST = new URL(SITE_DOMAINS.pc).hostname;
const MOBILE_HOST = new URL(SITE_DOMAINS.mobile).hostname;

type SiteType = 'desktop' | 'mobile';

export function middleware(request: NextRequest) {
  const currentSite = resolveCurrentSite(request.nextUrl.hostname);

  if (!currentSite) {
    return NextResponse.next();
  }

  const targetSite = resolveTargetSite({
    host: request.nextUrl.host,
    userAgent: request.headers.get('user-agent') ?? '',
    preference: request.cookies.get(SITE_PREFERENCE_COOKIE_NAME)?.value ?? '',
  });

  if (targetSite === currentSite) {
    return NextResponse.next();
  }

  const destination = new URL(
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
    targetSite === 'mobile' ? SITE_DOMAINS.mobile : SITE_DOMAINS.pc,
  );

  return NextResponse.redirect(destination, 307);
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

function resolveCurrentSite(host: string): SiteType | null {
  const normalizedHost = host.split(':')[0]?.toLowerCase();

  if (normalizedHost === PC_HOST) {
    return 'desktop';
  }

  if (normalizedHost === MOBILE_HOST) {
    return 'mobile';
  }

  return null;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
