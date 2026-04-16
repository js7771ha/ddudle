import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RootLayout from '../app/layout';
import { HomePageContent } from '../app/page';
import BoardPage from '../app/boards/[slug]/page';
import PostPage from '../app/posts/[postId]/page';

const fetchMock = vi.fn<typeof fetch>();

describe('public SSR pages', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
  });

  it('renders the public home shell with the ddudle brand and board links', async () => {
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

    const html = renderToStaticMarkup(
      createElement(RootLayout, undefined, await HomePageContent()),
    );

    expect(html).toContain('떠들');
    expect(html).toContain('/boards/free');
    expect(html).toContain('자유 게시판');
    expect(html).toContain('검증 회원 작성');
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
          showTopAd: true,
          showListMiddleAd: false,
          showBottomAd: true,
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
    expect(html).toContain('AdSense Slot: board-top-free');
    expect(html).toContain('댓글 2');
  });

  it('renders the post page with its comment thread', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        post: {
          id: 'post-1',
          title: '첫 글',
          contentMarkdown: '# 안녕하세요',
          createdAt: '2026-04-16T12:00:00.000Z',
          authorName: '작성자',
          board: {
            slug: 'free',
            name: '자유 게시판',
          },
        },
        comments: [
          {
            id: 'comment-1',
            authorName: '댓글러',
            contentMarkdown: '반가워요',
            createdAt: '2026-04-16T12:30:00.000Z',
          },
        ],
      }),
    );

    const html = renderToStaticMarkup(
      await PostPage({
        params: Promise.resolve({ postId: 'post-1' }),
      }),
    );

    expect(html).toContain('첫 글');
    expect(html).toContain('자유 게시판');
    expect(html).toContain('작성자');
    expect(html).toContain('안녕하세요');
    expect(html).toContain('반가워요');
    expect(html).toContain('댓글러');
  });
});

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    json: async () => data,
  } as Response;
}
