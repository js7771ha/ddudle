export const APP_PLATFORMS = ['pc', 'mobile'] as const;
export const SITE_DOMAINS = ['www', 'm'] as const;

export type AppPlatform = (typeof APP_PLATFORMS)[number];
export type SiteDomain = (typeof SITE_DOMAINS)[number];

export type TrackingEvent<Name extends string, Params extends Record<string, unknown>> = {
  name: Name;
  params: Params;
};

export function buildPageViewEvent(input: {
  appPlatform: AppPlatform;
  siteDomain: SiteDomain;
  path: string;
}): TrackingEvent<
  'page_view',
  {
    app_platform: AppPlatform;
    site_domain: SiteDomain;
    path: string;
  }
> {
  return {
    name: 'page_view',
    params: {
      app_platform: input.appPlatform,
      site_domain: input.siteDomain,
      path: input.path,
    },
  };
}
