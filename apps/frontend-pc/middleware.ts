import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { resolveCurrentSite, resolveTargetSite } from '@ddudle/shared-config/site-switch';
import { SITE_DOMAINS } from '@ddudle/shared-config/domains';
import { SITE_PREFERENCE_COOKIE_NAME } from '@ddudle/shared-config/site-switch';

export { resolveTargetSite } from '@ddudle/shared-config/site-switch';

export function middleware(request: NextRequest) {
  const requestHost =
    request.headers.get('x-forwarded-host') ??
    request.headers.get('host') ??
    request.nextUrl.host;
  const currentSite = resolveCurrentSite(requestHost);

  if (!currentSite) {
    return NextResponse.next();
  }

  const targetSite = resolveTargetSite({
    host: requestHost,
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
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
