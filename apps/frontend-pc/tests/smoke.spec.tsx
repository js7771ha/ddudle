import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import RootLayout, { metadata } from '../app/layout';
import { HomePageContent } from '../app/page';
import { getSessionUser } from '../lib/auth';

vi.mock('../lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/auth')>();

  return {
    ...actual,
    getSessionUser: vi.fn(),
  };
});

vi.mock('next/navigation', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next/navigation')>();

  return {
    ...actual,
    useRouter: () => ({
      push: vi.fn(),
      refresh: vi.fn(),
    }),
  };
});

const fetchMock = vi.fn<typeof fetch>();

describe('frontend-pc workspace', () => {
  it('renders the real app shell with the home page content', async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    vi.mocked(getSessionUser).mockResolvedValue(null);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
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
    } as Response);
    vi.stubGlobal('fetch', fetchMock);

    const html = renderToStaticMarkup(
      await RootLayout({ children: await HomePageContent() }),
    );

    expect(metadata.title).toBe('떠들 (ddudle) - 검증 회원 기반 커뮤니티');
    expect(html).toContain('lang="ko"');
    expect(html).toContain('data-platform="pc"');
    expect(html).toContain('떠들 beta');
    expect(html).toContain('커뮤니티 홈');
  });

  it('renders the shell even when server-side API requests fail', async () => {
    process.env.INTERNAL_API_BASE_URL = 'http://api:3001';
    vi.mocked(getSessionUser).mockRejectedValueOnce(new TypeError('fetch failed'));
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    vi.stubGlobal('fetch', fetchMock);

    const html = renderToStaticMarkup(
      await RootLayout({ children: createElement('div', undefined, 'fallback child') }),
    );

    expect(html).toContain('떠들 beta');
    expect(html).toContain('fallback child');
    expect(html).toContain('전체 게시판');
  });
});
