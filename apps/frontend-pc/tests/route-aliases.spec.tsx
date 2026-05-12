import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomeAliasPage from '../app/home/page';
import BoardAliasPage from '../app/board/[id]/page';
import PostAliasPage from '../app/post/[id]/page';
import { getSessionUser } from '../lib/auth';

vi.mock('../lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/auth')>();

  return {
    ...actual,
    getSessionUser: vi.fn(),
  };
});

const fetchMock = vi.fn<typeof fetch>();

describe('frontend-pc route aliases', () => {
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

  it('renders /home with alias board links', async () => {
    fetchMock.mockResolvedValueOnce(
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

    const html = renderToStaticMarkup(await HomeAliasPage());

    expect(html).toContain('커뮤니티 홈');
    expect(html).toContain('/board/free');
    expect(html).not.toContain('/boards/free');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/boards', {
      next: { revalidate: 30 },
    });
  });

  it('renders /board/[id] with alias navigation while fetching the legacy board resource', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        board: {
          id: 1,
          slug: 'free',
          name: '자유 게시판',
          depth: 1,
          pathSlug: 'free',
          identityMode: 'NICKNAME',
          writeRule: 'VERIFIED_MEMBER',
          hasChildren: false,
        },
        posts: [
          {
            id: 1,
            title: '첫 글',
            authorName: '작성자',
            createdAt: '2026-04-16T12:00:00.000Z',
            commentCount: 2,
          },
        ],
        pagination: {
          page: 1,
          pageSize: 30,
          totalCount: 1,
          totalPages: 1,
        },
        adPolicy: {
          boardSlug: 'free',
          showTopAd: true,
          showListMiddleAd: false,
          showBottomAd: true,
        },
      }),
    );

    const html = renderToStaticMarkup(
      await BoardAliasPage({
        params: Promise.resolve({ id: 'free' }),
      }),
    );

    expect(html).toContain('자유 게시판');
    expect(html).toContain('첫 글');
    expect(html).toContain('/write/free');
    expect(html).toContain('/post/1');
    expect(html).not.toContain('/posts/1');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/boards/free', {
      next: { revalidate: 30 },
    });
  });

  it('renders /post/[id] with alias board navigation while fetching the legacy post resource', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        post: {
          id: 1,
          title: '첫 글',
          contentHtml: '<h1>안녕하세요</h1>',
          createdAt: '2026-04-16T12:00:00.000Z',
          authorName: '익명',
          imageObjectKeys: ['posts/1/cover.png'],
          board: {
            slug: 'free',
            name: '자유 게시판',
            pathSlug: 'free',
          },
        },
        comments: [
          {
            id: 1,
            authorName: '익명',
            contentMarkdown: '반가워요',
            createdAt: '2026-04-16T12:30:00.000Z',
            imageObjectKeys: ['comments/1/reply.png'],
          },
        ],
      }),
    );

    const html = renderToStaticMarkup(
      await PostAliasPage({
        params: Promise.resolve({ id: '1' }),
      }),
    );

    expect(html).toContain('첫 글');
    expect(html).toContain('자유 게시판');
    expect(html).toContain('/board/free');
    expect(html).not.toContain('/boards/free');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/posts/1', {
      next: { revalidate: 30 },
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
