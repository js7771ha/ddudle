import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RootLayout from '../app/layout';
import HomePage, { HomePageContent } from '../app/page';
import BoardPage from '../app/boards/[slug]/page';
import PostPage from '../app/posts/[postId]/page';
import { SiteHeader } from '../components/site-header';
import { getSessionUser } from '../lib/auth';

vi.mock('../lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/auth')>();

  return {
    ...actual,
    getSessionUser: vi.fn(),
  };
});

const fetchMock = vi.fn<typeof fetch>();

describe('frontend-pc public SSR pages', () => {
  const getSessionUserMock = vi.mocked(getSessionUser);

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    fetchMock.mockReset();
    getSessionUserMock.mockReset();
    getSessionUserMock.mockResolvedValue(null);
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    delete process.env.INTERNAL_API_BASE_URL;
    delete process.env.NEXT_PUBLIC_UPLOADS_BASE_URL;
  });

  it('renders the public home shell with the ddudle brand and board links', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        items: [
          {
            slug: 'free',
            name: '자유 게시판',
            sortOrder: 1,
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            identityMode: 'NICKNAME',
          },
        ],
      }),
    );

    const html = renderToStaticMarkup(
      await RootLayout({ children: await HomePageContent() }),
    );

    expect(html).toContain('떠들');
    expect(html).toContain('data-platform="pc"');
    expect(html).toContain('/boards/free');
    expect(html).toContain('자유 게시판');
    expect(html).toContain('검증 회원 작성');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/boards', {
      next: { revalidate: 30 },
    });
  });

  it('does not include admin chrome hiding rules on the public home shell', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        items: [],
      }),
    );

    const html = renderToStaticMarkup(
      await RootLayout({ children: await HomePageContent() }),
    );

    expect(html).not.toContain('#global-top-leaderboard-shell {');
    expect(html).not.toContain('.sidebar-right { display: none');
    expect(html).not.toContain('.app-container {');
  });

  it('renders the board page with public posts and enabled ad slots', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        board: {
          slug: 'free',
          name: '자유 게시판',
          identityMode: 'NICKNAME',
          writeRule: 'VERIFIED_MEMBER',
        },
        posts: [
          {
            id: 'post-1',
            title: '첫 글',
            authorName: '작성자',
            createdAt: '2026-04-16T12:00:00.000Z',
            commentCount: 2,
          },
        ],
        adPolicy: {
          boardSlug: 'free',
          boardTopAd: true,
          boardListMiddleAd: false,
          postTopAd: true,
          postBottomAd: true,
        },
      }),
    );

    const html = renderToStaticMarkup(
      await BoardPage({
        params: Promise.resolve({ slug: 'free' }),
      }),
    );

    expect(html).toContain('자유 게시판');
    expect(html).toContain('첫 글');
    expect(html).toContain('/posts/post-1');
    expect(html).toContain('board-top-free');
    expect(html).toContain('>2</span>');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/boards/free', {
      next: { revalidate: 30 },
    });
  });

  it('renders the board list middle ad only when the policy enables an existing list slot', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        board: {
          slug: 'free',
          name: '자유 게시판',
          identityMode: 'NICKNAME',
          writeRule: 'VERIFIED_MEMBER',
        },
        posts: Array.from({ length: 8 }, (_, index) => ({
          id: `post-${index + 1}`,
          title: `글 ${index + 1}`,
          authorName: '작성자',
          createdAt: '2026-04-16T12:00:00.000Z',
          commentCount: 0,
        })),
        adPolicy: {
          boardSlug: 'free',
          boardTopAd: false,
          boardListMiddleAd: true,
          postTopAd: false,
          postBottomAd: false,
        },
      }),
    );

    const html = renderToStaticMarkup(
      await BoardPage({
        params: Promise.resolve({ slug: 'free' }),
      }),
    );

    expect(html).toContain('board-list-middle-free');
    expect(html).not.toContain('board-top-free');
  });

  it('renders the post page with its comment thread', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        post: {
          id: 'post-1',
          title: '첫 글',
          contentMarkdown: '# 안녕하세요',
          createdAt: '2026-04-16T12:00:00.000Z',
          authorName: '익명',
          imageObjectKeys: ['posts/post-1/cover.png'],
          board: {
            slug: 'free',
            name: '자유 게시판',
          },
        },
        comments: [
          {
            id: 'comment-1',
            authorName: '익명',
            contentMarkdown: '반가워요',
            createdAt: '2026-04-16T12:30:00.000Z',
            imageObjectKeys: ['comments/comment-1/reply.png'],
          },
        ],
        adPolicy: {
          boardSlug: 'free',
          boardTopAd: true,
          boardListMiddleAd: false,
          postTopAd: true,
          postBottomAd: true,
        },
      }),
    );

    getSessionUserMock.mockResolvedValueOnce(null);

    const html = renderToStaticMarkup(
      await PostPage({
        params: Promise.resolve({ postId: 'post-1' }),
      }),
    );

    expect(html).toContain('첫 글');
    expect(html).toContain('자유 게시판');
    expect(html).toContain('익명');
    expect(html).toContain('안녕하세요');
    expect(html).toContain('반가워요');
    expect(html).toContain('/uploads/posts/post-1/cover.png');
    expect(html).toContain('/uploads/comments/comment-1/reply.png');
    expect(html).toContain('board-top-free');
    expect(html).toContain('pc-post-top');
    expect(html).toContain('pc-post-bottom');
    expect(html).not.toContain('pc-post-inline');
    expect(html.indexOf('board-top-free')).toBeLessThan(html.indexOf('첫 글'));
    expect(html.indexOf('첫 글')).toBeLessThan(html.indexOf('pc-post-top'));
    expect(html.indexOf('pc-post-top')).toBeLessThan(html.indexOf('pc-post-bottom'));
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/posts/post-1', {
      next: { revalidate: 30 },
    });
  });

  it('uses the internal API base by default for SSR fetches when no public override is set', async () => {
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    process.env.INTERNAL_API_BASE_URL = 'http://api:3001';
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [] }));

    await HomePageContent();

    expect(fetchMock).toHaveBeenCalledWith('http://api:3001/boards', {
      next: { revalidate: 30 },
    });
  });

  it('renders the home route as a suspense shell for SSR data loading', () => {
    const html = renderToStaticMarkup(createElement(HomePage));

    expect(html).toContain('커뮤니티 홈');
    expect(html).not.toContain('/login');
    expect(html).not.toContain('/register');
  });

  it('does not expose login or register links before those routes exist', () => {
    const html = renderToStaticMarkup(
      createElement(SiteHeader, { boards: [], canAccessAdmin: false }),
    );

    expect(html).toContain('홈');
    expect(html).not.toContain('/login');
    expect(html).not.toContain('/register');
  });

  it('turns a 404 board fetch into route-level notFound behavior', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ message: 'missing' }, { ok: false, status: 404 }),
    );

    await expect(
      BoardPage({
        params: Promise.resolve({ slug: 'missing' }),
      }),
    ).rejects.toMatchObject({
      digest: expect.stringContaining('NEXT_HTTP_ERROR_FALLBACK;404'),
    });
  });

  it('turns a 404 post fetch into route-level notFound behavior', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ message: 'missing' }, { ok: false, status: 404 }),
    );

    await expect(
      PostPage({
        params: Promise.resolve({ postId: 'missing' }),
      }),
    ).rejects.toMatchObject({
      digest: expect.stringContaining('NEXT_HTTP_ERROR_FALLBACK;404'),
    });
  });
});

function jsonResponse(
  data: unknown,
  options?: {
    ok?: boolean;
    status?: number;
  },
): Response {
  return {
    ok: options?.ok ?? true,
    status: options?.status ?? 200,
    json: async () => data,
  } as Response;
}
