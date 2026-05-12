import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RootLayout, { metadata } from '../app/layout';
import HomePage from '../app/(public)/home/page';
import BoardPage from '../app/(public)/board/[id]/page';
import PostPage from '../app/(public)/post/[id]/page';
import { getSessionUser } from '../lib/auth';

vi.mock('../lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/auth')>();

  return {
    ...actual,
    getSessionUser: vi.fn(),
  };
});

describe('frontend-mobile public pages', () => {
  const getSessionUserMock = vi.mocked(getSessionUser);

  afterEach(() => {
    getSessionUserMock.mockReset();
  });

  it('renders the mobile shell around the home page', async () => {
    getSessionUserMock.mockResolvedValueOnce(null);

    const html = renderToStaticMarkup(
      await RootLayout({ children: await HomePage() }),
    );

    expect(metadata.title).toBe('떠들 모바일');
    expect(html).toContain('lang="ko"');
    expect(html).toContain('data-platform="mobile"');
    expect(html).toContain('떠들 모바일');
    expect(html).toContain('홈');
    expect(html).toContain('손안에서 빠르게 읽는 떠들 공개 피드');
  });

  it('shows a signed-in member summary instead of guest auth links in the mobile shell', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 3,
      nickname: '모바일회원',
      status: 'active',
      permissions: ['member.manage'],
    });

    const html = renderToStaticMarkup(
      await RootLayout({ children: await HomePage() }),
    );

    expect(html).toContain('모바일회원');
    expect(html).toContain('활동 중');
    expect(html).toContain('/mypage');
    expect(html).toContain('/admin');
    expect(html).not.toContain('로그인');
    expect(html).not.toContain('회원가입');
    expect(html).not.toContain('ID/PW 찾기');
  });

  it('renders the board page with the selected board id', async () => {
    getSessionUserMock.mockResolvedValueOnce(null);

    const html = renderToStaticMarkup(
      await BoardPage({
        params: Promise.resolve({ id: 'free' }),
      }),
    );

    expect(html).toContain('게시판 free');
    expect(html).toContain('모바일 공개 게시판');
    expect(html).toContain('/post/free-hot');
  });

  it('renders the post page with a mobile-first reading layout', async () => {
    getSessionUserMock.mockResolvedValueOnce(null);

    const html = renderToStaticMarkup(
      await PostPage({
        params: Promise.resolve({ id: 'free-hot' }),
      }),
    );

    expect(html).toContain('게시글 free-hot');
    expect(html).toContain('모바일 본문 미리보기');
    expect(html).toContain('/board/free');
  });
});
