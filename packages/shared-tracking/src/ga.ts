import type { AppPlatform, SiteDomain, TrackingEvent } from './events';

export const GA_SCRIPT_SOURCE = 'https://www.googletagmanager.com/gtag/js';

export function buildGaScriptUrl(measurementId: string) {
  return `${GA_SCRIPT_SOURCE}?id=${encodeURIComponent(measurementId)}`;
}

export function buildGaBootstrapScript() {
  return [
    'window.dataLayer = window.dataLayer || [];',
    'function gtag(){dataLayer.push(arguments);}',
    'window.gtag = window.gtag || gtag;',
  ].join('\n');
}

export function buildGaConfigScript(input: {
  measurementId: string;
  appPlatform: AppPlatform;
  siteDomain: SiteDomain;
  sendPageView?: boolean;
}) {
  return [
    "gtag('js', new Date());",
    `gtag('config', ${JSON.stringify(input.measurementId)}, ${JSON.stringify({
      send_page_view: input.sendPageView ?? false,
      app_platform: input.appPlatform,
      site_domain: input.siteDomain,
    })});`,
  ].join('\n');
}

export function buildGaEventScript(event: TrackingEvent<string, Record<string, unknown>>) {
  return `gtag('event', ${JSON.stringify(event.name)}, ${JSON.stringify(event.params)});`;
}
