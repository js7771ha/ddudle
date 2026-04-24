import { describe, expect, it } from 'vitest';
import { buildPageViewEvent } from '@ddudle/shared-tracking/events';

describe('공통 페이지뷰 이벤트', () => {
  it('PC 앱은 플랫폼과 도메인 차원을 항상 포함한다', () => {
    expect(
      buildPageViewEvent({
        appPlatform: 'pc',
        siteDomain: 'www',
        path: '/post/123',
      }),
    ).toMatchObject({
      name: 'page_view',
      params: {
        app_platform: 'pc',
        site_domain: 'www',
        path: '/post/123',
      },
    });
  });
});
