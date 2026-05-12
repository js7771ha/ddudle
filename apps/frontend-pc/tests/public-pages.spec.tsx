import { createElement } from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RootLayout from '../app/layout';
import HomePage, { HomePageContent } from '../app/page';
import AllBoardsPage from '../app/boards/page';
import BoardPage from '../app/[...boardPath]/page';
import PostPage from '../app/[boardSlug]/[childSlug]/[leafSlug]/posts/[postId]/page';
import { MemberMenuDialog } from '../components/header-user-menu';
import { AdBanner } from '../components/ad-banner';
import { SiteHeader } from '../components/site-header';
import { SidebarRight } from '../components/sidebar-right';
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
            id: 11,
            slug: 'community',
            name: '커뮤니티',
            depth: 1,
            pathSlug: 'community',
            hasChildren: true,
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
    expect(html).toContain('/community');
    expect(html).toContain('커뮤니티');
    expect(html).toContain('검증 회원 작성');
    expect(html).toContain('data-dc-list="boards"');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/boards', {
      next: { revalidate: 30 },
    });
  });

  it('renders the all-boards page with dense root/category/gallery sections', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 1,
            slug: 'main-board',
            name: '메인 게시판',
            depth: 1,
            pathSlug: 'main-board',
            children: [
              {
                id: 2,
                slug: 'game',
                name: '게임',
                depth: 2,
                pathSlug: 'main-board/game',
                children: [
                  {
                    id: 3,
                    slug: 'league-of-legends',
                    name: '리그 오브 레전드',
                    depth: 3,
                    pathSlug: 'main-board/game/league-of-legends',
                    children: [],
                  },
                ],
              },
            ],
          },
        ],
      }),
    );

    const html = renderToStaticMarkup(await AllBoardsPage());

    expect(html).toContain('전체 게시판');
    expect(html).toContain('메인 게시판');
    expect(html).toContain('게임');
    expect(html).toContain('리그 오브 레전드');
    expect(html).toContain('data-all-boards-page="true"');
    expect(html).toContain('data-all-board-root="main-board"');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/boards/all', {
      next: { revalidate: 30 },
    });
  });

  it('shows a member summary instead of guest auth links when the viewer is signed in', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 7,
      nickname: '돌아온고양이',
      status: 'active',
      permissions: ['member.manage'],
    });
    fetchMock.mockResolvedValue(
      jsonResponse({
        items: [],
      }),
    );

    const html = renderToStaticMarkup(
      await RootLayout({ children: await HomePageContent() }),
    );

    expect(html).toContain('돌아온고양이');
    expect(html).not.toContain('로그인');
    expect(html).not.toContain('회원가입');
    expect(html).not.toContain('ID/PW 찾기');
  });

  it('renders compact authenticated actions in the top-right header area', () => {
    const html = renderToStaticMarkup(
      createElement(SiteHeader, {
        boards: [],
        canAccessAdmin: true,
        user: {
          id: 7,
          nickname: '돌아온고양이',
          status: 'active',
          permissions: ['member.manage'],
        },
      }),
    );

    expect(html).toContain('돌아온고양이');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('▾');
    expect(html).toContain('font-size:12px');
    expect(html).not.toContain('🔥 인기게시판');
    expect(html).not.toMatch(/>홈</);
  });

  it('renders the dc-style two-tier header chrome with member info beside recent visits', () => {
    const html = renderToStaticMarkup(
      createElement(SiteHeader, {
        boards: [{
          slug: 'main-board',
          name: '메인 게시판',
          pathSlug: 'main-board',
          children: [
            {
              slug: 'game',
              name: '게임',
              pathSlug: 'main-board/game',
              children: [
                {
                  slug: 'league-of-legends',
                  name: '리그 오브 레전드',
                  pathSlug: 'main-board/game/league-of-legends',
                  children: [],
                },
              ],
            },
          ],
        }],
        canAccessAdmin: false,
        user: null,
      }),
    );

    expect(html).toContain('data-header-primary="true"');
    expect(html).toContain('data-header-nav="true"');
    expect(html).toContain('data-board-nav-menu="true"');
    expect(html).toContain('data-board-nav-trigger="true"');
    expect(html).toContain('메인 게시판');
    expect(html).toContain('background:var(--primary)');
    expect(html).not.toContain('data-header-utility="true"');
    expect(html).not.toContain('최근 방문');
  });

  it('does not expose guest auth links in the header for signed-in members', () => {
    const html = renderToStaticMarkup(
      createElement(SiteHeader, {
        boards: [],
        canAccessAdmin: false,
        user: {
          id: 8,
          nickname: '일반회원',
          status: 'active',
          permissions: [],
        },
      }),
    );

    expect(html).toContain('일반회원');
    expect(html).not.toContain('/login');
    expect(html).not.toContain('/register');
  });

  it('renders mypage, logout, and admin actions inside the member dropdown for admins', () => {
    const html = renderToStaticMarkup(
      createElement(MemberMenuDialog, {
        canAccessAdmin: true,
        onClose: () => undefined,
        onLogout: () => undefined,
      }),
    );

    expect(html).toContain('role="menu"');
    expect(html).toContain('/mypage');
    expect(html).toContain('/admin');
    expect(html).toContain('로그아웃');
    expect(html).toContain('border-radius:4px');
  });

  it('hides the admin action inside the member modal for general members', () => {
    const html = renderToStaticMarkup(
      createElement(MemberMenuDialog, {
        canAccessAdmin: false,
        onClose: () => undefined,
        onLogout: () => undefined,
      }),
    );

    expect(html).toContain('/mypage');
    expect(html).toContain('로그아웃');
    expect(html).not.toContain('/admin');
  });

  it('does not render auth controls or member summary in the right sidebar', () => {
    const guestHtml = renderToStaticMarkup(createElement(SidebarRight, { user: null }));
    const memberHtml = renderToStaticMarkup(
      createElement(SidebarRight, {
        user: {
          id: 9,
          nickname: '사이드회원',
          status: 'active',
          permissions: ['member.manage'],
        },
      }),
    );

    expect(guestHtml).toContain('🔥 실시간 베스트');
    expect(guestHtml).not.toContain('/login');
    expect(guestHtml).not.toContain('/register');
    expect(guestHtml).not.toContain('ID/PW 찾기');
    expect(memberHtml).not.toContain('사이드회원');
    expect(memberHtml).not.toContain('/mypage');
    expect(memberHtml).not.toContain('/admin');
  });

  it('renders a more compact top and sidebar ad footprint', () => {
    const topHtml = renderToStaticMarkup(
      createElement(AdBanner, { type: 'top', slot: 'homeTop' }),
    );
    const sidebarHtml = renderToStaticMarkup(
      createElement(AdBanner, { type: 'sidebar', slot: 'sidebarPrimary' }),
    );

    expect(topHtml).toContain('height:64px');
    expect(topHtml).toContain('min-height:64px');
    expect(sidebarHtml).toContain('min-height:180px');
  });

  it('shrinks the right rail width in the global stylesheet', () => {
    const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

    expect(css).toContain('--right-width: 248px;');
  });

  it('keeps the pc shell fixed-width instead of collapsing responsively', () => {
    const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

    expect(css).toContain('min-width: 1440px;');
    expect(css).toContain('max-width: 1180px;');
    expect(css).not.toContain('@media (max-width: 1400px)');
    expect(css).not.toContain('@media (max-width: 1000px)');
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

    expect(html).toContain('padding:8px 12px 0 12px');
    expect(html).toContain('max-width:1204px');
    expect(html).toContain('max-width:1180px');
    expect(html).not.toContain('#global-top-leaderboard-shell {');
    expect(html).not.toContain('.sidebar-right { display: none');
    expect(html).not.toContain('.app-container {');
  });

  it('renders a 1depth board page with child boards instead of posts', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        board: {
          id: 11,
          slug: 'community',
          name: '커뮤니티',
          depth: 1,
          pathSlug: 'community',
          identityMode: 'NICKNAME',
          writeRule: 'VERIFIED_MEMBER',
          hasChildren: true,
        },
        children: [
          {
            id: 21,
            slug: 'hobby',
            name: '취미',
            depth: 2,
            pathSlug: 'community/hobby',
            hasChildren: true,
          },
        ],
        posts: [],
        pagination: {
          page: 1,
          pageSize: 30,
          totalCount: 0,
          totalPages: 0,
        },
        adPolicy: {
          boardSlug: 'community',
          boardTopAd: true,
          boardListMiddleAd: false,
          postTopAd: true,
          postBottomAd: true,
        },
      }),
    );

    const html = renderToStaticMarkup(
      await BoardPage({
        params: Promise.resolve({ boardPath: ['community'] }),
      }),
    );

    expect(html).toContain('커뮤니티');
    expect(html).toContain('취미');
    expect(html).toContain('/community/hobby');
    expect(html).not.toContain('글쓰기');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/boards/community', {
      next: { revalidate: 30 },
    });
  });

  it('renders a 2depth board page with grandchild boards instead of posts', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        board: {
          id: 21,
          slug: 'hobby',
          name: '취미',
          depth: 2,
          pathSlug: 'community/hobby',
          identityMode: 'NICKNAME',
          writeRule: 'VERIFIED_MEMBER',
          hasChildren: true,
        },
        children: [
          {
            id: 31,
            slug: 'photo',
            name: '사진',
            depth: 3,
            pathSlug: 'community/hobby/photo',
            hasChildren: false,
          },
        ],
        posts: [],
        pagination: {
          page: 1,
          pageSize: 30,
          totalCount: 0,
          totalPages: 0,
        },
        adPolicy: {
          boardSlug: 'hobby',
          boardTopAd: false,
          boardListMiddleAd: false,
          postTopAd: false,
          postBottomAd: false,
        },
      }),
    );

    const html = renderToStaticMarkup(
      await BoardPage({
        params: Promise.resolve({ boardPath: ['community', 'hobby'] }),
      }),
    );

    expect(html).toContain('취미');
    expect(html).toContain('사진');
    expect(html).toContain('게시판 이용안내');
    expect(html).not.toContain('닉네임 공개');
    expect(html).not.toContain('검증 회원 작성');
    expect(html).toContain('/community/hobby/photo');
    expect(html).not.toContain('글쓰기');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/boards/community/hobby', {
      next: { revalidate: 30 },
    });
  });

  it('renders a 3depth leaf board page with path-aware post detail URLs', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        board: {
          id: 31,
          slug: 'photo',
          name: '사진',
          depth: 3,
          pathSlug: 'community/hobby/photo',
          identityMode: 'NICKNAME',
          writeRule: 'VERIFIED_MEMBER',
          hasChildren: false,
        },
        children: [],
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
          boardSlug: 'photo',
          boardTopAd: true,
          boardListMiddleAd: false,
          postTopAd: true,
          postBottomAd: true,
        },
      }),
    );

    const html = renderToStaticMarkup(
      await BoardPage({
        params: Promise.resolve({ boardPath: ['community', 'hobby', 'photo'] }),
      }),
    );

    expect(html).toContain('사진');
    expect(html).toContain('첫 글');
    expect(html).toContain('게시판 이용안내');
    expect(html).not.toContain('3depth');
    expect(html).not.toContain('닉네임 공개');
    expect(html).not.toContain('검증 회원 작성');
    expect(html).toContain('/community/hobby/photo/posts/1');
    expect(html).toContain('글쓰기');
    expect(html).toContain('전체글');
    expect(html).toContain('개념글');
    expect(html).toContain('게시글 페이지네이션');
    expect(html).toContain('>1<');
    expect(html).not.toContain('&lt;&lt;');
    expect(html).toContain('data-dc-post-table="true"');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/boards/community/hobby/photo', {
      next: { revalidate: 30 },
    });
  });

  it('renders the board list middle ad only when the policy enables an existing list slot', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        board: {
          id: 31,
          slug: 'photo',
          name: '사진',
          depth: 3,
          pathSlug: 'community/hobby/photo',
          identityMode: 'NICKNAME',
          writeRule: 'VERIFIED_MEMBER',
          hasChildren: false,
        },
        children: [],
        posts: Array.from({ length: 8 }, (_, index) => ({
          id: index + 1,
          title: `글 ${index + 1}`,
          authorName: '작성자',
          createdAt: '2026-04-16T12:00:00.000Z',
          commentCount: 0,
        })),
        pagination: {
          page: 1,
          pageSize: 30,
          totalCount: 8,
          totalPages: 1,
        },
        adPolicy: {
          boardSlug: 'photo',
          boardTopAd: false,
          boardListMiddleAd: true,
          postTopAd: false,
          postBottomAd: false,
        },
      }),
    );

    const html = renderToStaticMarkup(
      await BoardPage({
        params: Promise.resolve({ boardPath: ['community', 'hobby', 'photo'] }),
      }),
    );

    expect(html).toContain('board-list-middle-photo');
    expect(html).not.toContain('board-top-photo');
  });

  it('renders paginated controls with first-prev-next-last buttons when pages exceed ten', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        board: {
          id: 31,
          slug: 'photo',
          name: '사진',
          depth: 3,
          pathSlug: 'community/hobby/photo',
          identityMode: 'NICKNAME',
          writeRule: 'VERIFIED_MEMBER',
          hasChildren: false,
        },
        children: [],
        posts: Array.from({ length: 30 }, (_, index) => ({
          id: index + 1,
          title: `글 ${index + 1}`,
          authorName: '작성자',
          createdAt: '2026-04-16T12:00:00.000Z',
          commentCount: 0,
        })),
        pagination: {
          page: 11,
          pageSize: 30,
          totalCount: 330,
          totalPages: 11,
        },
        adPolicy: {
          boardSlug: 'photo',
          boardTopAd: false,
          boardListMiddleAd: false,
          postTopAd: false,
          postBottomAd: false,
        },
      }),
    );

    const html = renderToStaticMarkup(
      await BoardPage({
        params: Promise.resolve({ boardPath: ['community', 'hobby', 'photo'] }),
        searchParams: Promise.resolve({ page: '11' }),
      }),
    );

    expect(html).toContain('&lt;&lt;');
    expect(html).toContain('&lt;');
    expect(html).toContain('&gt;');
    expect(html).toContain('&gt;&gt;');
    expect(html).toContain('/community/hobby/photo?page=10');
    expect(html).toContain('/community/hobby/photo?page=11');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/boards/community/hobby/photo?page=11', {
      next: { revalidate: 30 },
    });
  });

  it('renders the post page with its comment thread', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        post: {
          id: 1,
          title: '첫 글',
          contentHtml: '<h1>안녕하세요</h1><p><img src="/uploads/posts/1/cover.png" alt="커버"/></p>',
          createdAt: '2026-04-16T12:00:00.000Z',
          authorName: '익명',
          imageObjectKeys: ['posts/1/cover.png'],
          board: {
            slug: 'photo',
            name: '사진',
            pathSlug: 'community/hobby/photo',
          },
        },
        comments: [
          {
            id: 2,
            authorName: '익명',
            contentMarkdown: '반가워요',
            createdAt: '2026-04-16T12:30:00.000Z',
            imageObjectKeys: ['comments/2/reply.png'],
          },
        ],
        adPolicy: {
          boardSlug: 'photo',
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
        params: Promise.resolve({ boardSlug: 'community', childSlug: 'hobby', leafSlug: 'photo', postId: '1' }),
      }),
    );

    expect(html).toContain('첫 글');
    expect(html).toContain('사진');
    expect(html).toContain('익명');
    expect(html).toContain('안녕하세요');
    expect(html).toContain('반가워요');
    expect(html).toContain('/uploads/posts/1/cover.png');
    expect(html).toContain('/uploads/comments/2/reply.png');
    expect(html).toContain('/community/hobby/photo');
    expect(html).toContain('board-top-photo');
    expect(html).toContain('pc-post-top');
    expect(html).toContain('pc-post-bottom');
    expect(html).not.toContain('pc-post-inline');
    expect(html.indexOf('board-top-photo')).toBeLessThan(html.indexOf('첫 글'));
    expect(html.indexOf('첫 글')).toBeLessThan(html.indexOf('pc-post-top'));
    expect(html.indexOf('pc-post-top')).toBeLessThan(html.indexOf('pc-post-bottom'));
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/posts/1', {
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

  it('shows compact guest auth links in the header when signed out', () => {
    const html = renderToStaticMarkup(
      createElement(SiteHeader, { boards: [], canAccessAdmin: false, user: null }),
    );

    expect(html).toContain('/login');
    expect(html).toContain('/register');
    expect(html).not.toContain('🔥 인기게시판');
    expect(html).not.toMatch(/>홈</);
  });

  it('turns a 404 board fetch into route-level notFound behavior', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ message: 'missing' }, { ok: false, status: 404 }),
    );

    await expect(
      BoardPage({
        params: Promise.resolve({ boardPath: ['missing'] }),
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
        params: Promise.resolve({ boardSlug: 'missing', childSlug: 'leaf', leafSlug: 'detail', postId: 'missing' }),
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
