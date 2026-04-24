import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AdminPage from '../app/admin/page';
import { getSessionUser } from '../lib/auth';

vi.mock('../lib/auth', () => ({
  getSessionUser: vi.fn(),
}));

describe('frontend-mobile admin pages', () => {
  const getSessionUserMock = vi.mocked(getSessionUser);

  afterEach(() => {
    getSessionUserMock.mockReset();
  });

  it('관리자 권한이 있으면 모바일 관리자 대시보드를 렌더링한다', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 'admin-1',
      nickname: '운영자',
      status: 'active',
      permissions: ['admin:console'],
    });

    const html = renderToStaticMarkup(await AdminPage());

    expect(html).toContain('모바일 관리자 대시보드');
    expect(html).toContain('운영자');
  });

  it('관리자 권한이 없으면 접근을 차단한다', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 'user-1',
      nickname: '일반회원',
      status: 'active',
      permissions: [],
    });

    const html = renderToStaticMarkup(await AdminPage());

    expect(html).toContain('접근 권한이 없습니다.');
    expect(html).not.toContain('모바일 관리자 대시보드');
  });

  it('모바일 앱은 이미지 포맷과 패키지 import 최적화를 켠다', async () => {
    // @ts-expect-error Local Next config is an ESM config file without a TS declaration.
    const config = (await import('../next.config.mjs')).default;

    expect(config.images.formats).toContain('image/webp');
    expect(config.experimental.optimizePackageImports).toContain('react');
  });
});
