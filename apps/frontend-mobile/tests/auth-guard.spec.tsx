import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MyPage from '../app/(member)/mypage/page';
import WritePage from '../app/(member)/write/[boardSlug]/page';
import { getSessionUser } from '../lib/auth';

vi.mock('../lib/auth', () => ({
  getSessionUser: vi.fn(),
}));

describe('frontend-mobile auth guards', () => {
  const getSessionUserMock = vi.mocked(getSessionUser);

  afterEach(() => {
    getSessionUserMock.mockReset();
  });

  it('마이페이지가 활성 회원 정보를 렌더링한다', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 'u-1',
      nickname: '테스터',
      status: 'active',
      permissions: ['admin:console'],
    });

    const html = renderToStaticMarkup(await MyPage());

    expect(html).toContain('마이페이지');
    expect(html).toContain('테스터');
    expect(html).toContain('active');
  });

  it('비로그인 사용자는 글쓰기 전에 로그인을 요구받는다', async () => {
    getSessionUserMock.mockResolvedValueOnce(null);

    const html = renderToStaticMarkup(
      await WritePage({
        params: Promise.resolve({ boardSlug: 'free' }),
      }),
    );

    expect(html).toContain('로그인 후 글을 작성할 수 있습니다.');
    expect(html).toContain('/login');
  });

  it('활성 회원만 모바일 글쓰기 화면에 진입한다', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 'u-2',
      nickname: '작성자',
      status: 'pending_verification',
      permissions: [],
    });

    const html = renderToStaticMarkup(
      await WritePage({
        params: Promise.resolve({ boardSlug: 'free' }),
      }),
    );

    expect(html).toContain('이메일 인증 후 작성할 수 있습니다.');
    expect(html).not.toContain('모바일 글쓰기');
  });
});
