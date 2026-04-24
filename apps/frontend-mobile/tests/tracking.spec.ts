import { describe, expect, it } from 'vitest';
import { buildPageViewEvent } from '@ddudle/shared-tracking/events';

describe('공통 페이지뷰 이벤트', () => {
  it('모바일 앱은 플랫폼과 도메인 차원을 항상 포함한다', () => {
    expect(
      buildPageViewEvent({
        appPlatform: 'mobile',
        siteDomain: 'm',
        path: '/post/123',
      }),
    ).toMatchObject({
      name: 'page_view',
      params: {
        app_platform: 'mobile',
        site_domain: 'm',
        path: '/post/123',
      },
    });
  });
});
