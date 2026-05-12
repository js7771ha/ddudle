import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminHomePage from '../app/admin/page';
import AdminAdsPage from '../app/admin/ads/page';
import AdminBoardsPage from '../app/admin/boards/page';
import AdminMembersPage from '../app/admin/members/page';
import AdminReportsPage from '../app/admin/reports/page';
import { resolveSubmitAction } from '../components/admin/board-editor-form';
import { ReportTable } from '../components/admin/report-table';
import { createAdminBoard, updateAdminBoard } from '../components/admin/admin-api';
import { getSessionUser } from '../lib/auth';

const { cookiesMock, fetchMock, createAdminBoardMock, updateAdminBoardMock } = vi.hoisted(() => ({
  cookiesMock: vi.fn(),
  fetchMock: vi.fn<typeof fetch>(),
  createAdminBoardMock: vi.fn(),
  updateAdminBoardMock: vi.fn(),
}));

vi.mock('server-only', () => ({}));

vi.mock('../lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/auth')>();

  return {
    ...actual,
    getSessionUser: vi.fn(),
  };
});

vi.mock('next/headers', () => ({
  cookies: cookiesMock,
}));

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

vi.mock('../components/admin/admin-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../components/admin/admin-api')>();

  return {
    ...actual,
    createAdminBoard: createAdminBoardMock,
    updateAdminBoard: updateAdminBoardMock,
  };
});

describe('admin SSR pages', () => {
  const getSessionUserMock = vi.mocked(getSessionUser);
  const createAdminBoardActionMock = vi.mocked(createAdminBoard);
  const updateAdminBoardActionMock = vi.mocked(updateAdminBoard);

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    getSessionUserMock.mockReset();
    cookiesMock.mockReset();
    fetchMock.mockReset();
    createAdminBoardActionMock.mockReset();
    updateAdminBoardActionMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    delete process.env.INTERNAL_API_BASE_URL;
  });

  it('renders the admin home dashboard with summary cards and quick entry links', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 1,
      nickname: 'operator',
      status: 'active',
      permissions: ['board.manage', 'moderation.manage'],
    });

    const html = renderToStaticMarkup(await AdminHomePage());

    expect(html).toContain('data-admin-page-header');
    expect(html).toContain('권한 있는 모듈 수');
    expect(html).toContain('시스템 상태');
    expect(html).toContain('대기 중인 신고');
    expect(html).toContain('게시판 관리');
    expect(html).toContain('신고 검토');
    expect(html).toContain('border-radius:2px');
  });

  it('renders the admin reports page from the live reports API response', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 1,
      nickname: 'operator',
      status: 'active',
      permissions: ['moderation.manage'],
    });
    cookiesMock.mockResolvedValue({
      getAll: () => [{ name: 'ddudle_session', value: 'opaque-session' }],
    });
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 1,
            targetType: 'POST',
            targetId: 1,
            reason: 'spam',
            status: 'OPEN',
            createdAt: '2026-04-16T12:00:00.000Z',
          },
        ],
      }),
    );

    const html = renderToStaticMarkup(await AdminReportsPage());

    expect(html).toContain('data-admin-page-header');
    expect(html).toContain('data-admin-section');
    expect(html).toContain('data-report-queue-summary');
    expect(html).toContain('data-report-table');
    expect(html).toContain('data-report-status-badge');
    expect(html).toContain('data-admin-badge');
    expect(html).toContain('신고 검토');
    expect(html).toContain('게시글');
    expect(html).toContain('신고 ID 1');
    expect(html).toContain('<code style="display:inline-flex;align-items:center;padding:4px 8px;border-radius:2px;background:#f8fafc;color:#334155;font-size:12px;font-weight:700">1</code>');
    expect(html).toContain('spam');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/admin/reports', {
      cache: 'no-store',
      headers: {
        cookie: 'ddudle_session=opaque-session',
      },
    });
  });

  it('renders the members page with shared admin sections and status badges', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 1,
      nickname: 'operator',
      status: 'active',
      permissions: ['member.manage'],
    });
    cookiesMock.mockResolvedValue({
      getAll: () => [{ name: 'ddudle_session', value: 'opaque-session' }],
    });
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 1,
            nickname: 'member',
            email: 'member@example.com',
            status: 'ACTIVE',
            permissions: ['board.manage'],
          },
        ],
      }),
    );

    const html = renderToStaticMarkup(await AdminMembersPage());

    expect(html).toContain('data-admin-page-header');
    expect(html).toContain('data-admin-section');
    expect(html).toContain('data-member-table');
    expect(html).toContain('data-member-status-badge');
    expect(html).toContain('data-admin-badge');
    expect(html).toContain('회원 관리');
    expect(html).toContain('member@example.com');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/admin/members', {
      cache: 'no-store',
      headers: {
        cookie: 'ddudle_session=opaque-session',
      },
    });
  });

  it('게시판 관리 페이지가 리스트 허브와 새 게시판 액션을 렌더링한다', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 1,
      nickname: 'operator',
      status: 'active',
      permissions: ['board.manage'],
    });
    cookiesMock.mockResolvedValue({
      getAll: () => [{ name: 'ddudle_session', value: 'opaque-session' }],
    });
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 1,
            slug: 'community',
            name: '커뮤니티',
            isActive: true,
            sortOrder: 1,
            depth: 1,
            parentId: null,
            pathSlug: 'community',
            hasChildren: true,
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: true,
            boardListMiddleAd: false,
            postTopAd: false,
            postBottomAd: true,
          },
          {
            id: 2,
            slug: 'hobby',
            name: '취미',
            isActive: true,
            sortOrder: 2,
            depth: 2,
            parentId: 1,
            pathSlug: 'community/hobby',
            hasChildren: true,
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: false,
            boardListMiddleAd: false,
            postTopAd: false,
            postBottomAd: false,
          },
          {
            id: 3,
            slug: 'photo',
            name: '사진',
            isActive: true,
            sortOrder: 3,
            depth: 3,
            parentId: 2,
            pathSlug: 'community/hobby/photo',
            hasChildren: false,
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: false,
            boardListMiddleAd: false,
            postTopAd: false,
            postBottomAd: false,
          },
        ],
      }),
    );

    const html = renderToStaticMarkup(await AdminBoardsPage());

    expect(html).toContain('data-admin-page-header');
    expect(html).toContain('data-admin-section');
    expect(html).toContain('등록된 게시판');
    expect(html).toContain('새 게시판 추가');
    expect(html).toContain('href="/admin/boards/new"');
    expect(html).toContain('커뮤니티');
    expect(html).toContain('취미');
    expect(html).toContain('사진');
    expect(html).toContain('보드 ID 1');
    expect(html).toContain('보드 ID 2');
    expect(html).toContain('보드 ID 3');
    expect(html).toContain('1depth');
    expect(html).toContain('2depth');
    expect(html).toContain('3depth');
    expect(html).toContain('community/hobby');
    expect(html).toContain('community/hobby/photo');
    expect(html).toContain('수정');
    expect(html).toContain('href="/admin/boards/community"');
    expect(html).toContain('하위 추가');
    expect(html).toContain('href="/admin/boards/new?parentId=1"');
    expect(html).toContain('href="/admin/boards/new?parentId=2"');
    expect(html).toContain('숨김');
    expect(html).toContain('게시판 광고: 상단 노출 / 리스트 숨김');
    expect(html).toContain('본문 광고: 상단 숨김 / 하단 노출');
    expect(html).not.toContain('data-board-policy-panel');
    expect(html).not.toContain('data-board-policy-form');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/admin/boards', {
      cache: 'no-store',
      headers: {
        cookie: 'ddudle_session=opaque-session',
      },
    });
  });

  it('신규 게시판 페이지가 편집 폼과 저장 액션을 렌더링한다', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 1,
      nickname: 'operator',
      status: 'active',
      permissions: ['board.manage'],
    });
    cookiesMock.mockResolvedValue({
      getAll: () => [{ name: 'ddudle_session', value: 'opaque-session' }],
    });
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 1,
            slug: 'community',
            name: '커뮤니티',
            isActive: true,
            sortOrder: 1,
            depth: 1,
            parentId: null,
            pathSlug: 'community',
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: false,
            boardListMiddleAd: false,
            postTopAd: false,
            postBottomAd: false,
          },
          {
            id: 2,
            slug: 'hobby',
            name: '취미',
            isActive: true,
            sortOrder: 2,
            depth: 2,
            parentId: 1,
            pathSlug: 'community/hobby',
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: false,
            boardListMiddleAd: false,
            postTopAd: false,
            postBottomAd: false,
          },
        ],
      }),
    );

    const { default: AdminBoardNewPage } = await import('../app/admin/boards/new/page');
    const html = renderToStaticMarkup(
      await AdminBoardNewPage({
        searchParams: Promise.resolve({}),
      }),
    );

    expect(html).toContain('data-admin-page-header');
    expect(html).toContain('data-admin-section');
    expect(html).toContain('새 게시판');
    expect(html).toContain('data-board-editor-form="true"');
    expect(html).toContain('게시판 생성');
    expect(html).toContain('name="parentId"');
    expect(html).toContain('최상위 게시판 (1depth)');
    expect(html).toContain('커뮤니티 · community');
    expect(html).toContain('취미 · community/hobby');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/admin/boards', {
      cache: 'no-store',
      headers: {
        cookie: 'ddudle_session=opaque-session',
      },
    });
  });

  it('신규 게시판 페이지가 선택된 부모 기준으로 하위 depth 생성을 안내한다', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 1,
      nickname: 'operator',
      status: 'active',
      permissions: ['board.manage'],
    });
    cookiesMock.mockResolvedValue({
      getAll: () => [{ name: 'ddudle_session', value: 'opaque-session' }],
    });
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 1,
            slug: 'community',
            name: '커뮤니티',
            isActive: true,
            sortOrder: 1,
            depth: 1,
            parentId: null,
            pathSlug: 'community',
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: false,
            boardListMiddleAd: false,
            postTopAd: false,
            postBottomAd: false,
          },
          {
            id: 2,
            slug: 'hobby',
            name: '취미',
            isActive: true,
            sortOrder: 2,
            depth: 2,
            parentId: 1,
            pathSlug: 'community/hobby',
            identityMode: 'NICKNAME',
            readRule: 'PUBLIC',
            writeRule: 'VERIFIED_MEMBER',
            boardTopAd: false,
            boardListMiddleAd: false,
            postTopAd: false,
            postBottomAd: false,
          },
        ],
      }),
    );

    const { default: AdminBoardNewPage } = await import('../app/admin/boards/new/page');
    const html = renderToStaticMarkup(
      await AdminBoardNewPage({
        searchParams: Promise.resolve({ parentId: '2' }),
      }),
    );

    expect(html).toContain('선택한 부모 아래에 3depth 게시판이 생성됩니다.');
    expect(html).toContain('<option value="2" selected="">취미 · community/hobby</option>');
    expect(html).toContain('border-radius:2px');
  });

  it('상세 페이지가 게시판 초기값을 채운 편집 폼을 렌더링한다', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 1,
      nickname: 'operator',
      status: 'active',
      permissions: ['board.manage'],
    });
    cookiesMock.mockResolvedValue({
      getAll: () => [{ name: 'ddudle_session', value: 'opaque-session' }],
    });
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        board: {
          id: 2,
          slug: 'hobby',
          name: '취미',
          isActive: true,
          sortOrder: 2,
          depth: 2,
          parentId: 1,
          pathSlug: 'community/hobby',
          hasChildren: true,
          identityMode: 'NICKNAME',
          readRule: 'PUBLIC',
          writeRule: 'VERIFIED_MEMBER',
          boardTopAd: true,
          boardListMiddleAd: false,
          postTopAd: true,
          postBottomAd: false,
        },
      }),
    );

    const { default: AdminBoardDetailPage } = await import('../app/admin/boards/[slug]/page');
    const html = renderToStaticMarkup(
      await AdminBoardDetailPage({
        params: Promise.resolve({ slug: 'hobby' }),
      }),
    );

    expect(html).toContain('data-admin-page-header');
    expect(html).toContain('data-admin-section');
    expect(html).toContain('게시판 상세');
    expect(html).toContain('취미');
    expect(html).toContain('slug: hobby');
    expect(html).toContain('정렬 순서: 2');
    expect(html).toContain('2depth');
    expect(html).toContain('community/hobby');
    expect(html).toContain('data-board-editor-form="true"');
    expect(html).toContain('name="slug"');
    expect(html).toContain('readOnly=""');
    expect(html).toContain('value="hobby"');
    expect(html).toContain('<option value="PUBLIC" selected="">전체 공개</option>');
    expect(html).toContain('게시판 광고');
    expect(html).toContain('본문 광고');
    expect(html).toContain('게시판 상단');
    expect(html).toContain('게시판 리스트');
    expect(html).toContain('본문 상단');
    expect(html).toContain('본문 하단');
    expect(html).toContain('name="boardTopAd"');
    expect(html).toContain('name="boardListMiddleAd"');
    expect(html).toContain('name="postTopAd"');
    expect(html).toContain('name="postBottomAd"');
    expect(html).toContain('게시판 저장');
    expect(html).toContain('data-admin-badge');
    expect(html).toContain('border-radius:2px');
    expect(html).not.toContain('name="parentId"');
    expect(html).not.toContain('name="depth"');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/admin/boards/hobby', {
      cache: 'no-store',
      headers: {
        cookie: 'ddudle_session=opaque-session',
      },
    });
  });

  it('renders the ads page with shared admin page header and follow-up section', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 1,
      nickname: 'operator',
      status: 'active',
      permissions: ['ads.manage'],
    });

    const html = renderToStaticMarkup(await AdminAdsPage());

    expect(html).toContain('data-admin-page-header');
    expect(html).toContain('data-admin-section');
    expect(html).toContain('광고 정책');
    expect(html).toContain('게시판 관리로 이동');
    expect(html).toContain('href="/admin/boards"');
  });

  it('renders a styled empty state for report queues with no open reports', () => {
    const html = renderToStaticMarkup(
      <ReportTable rows={[]} emptyMessage="열린 신고가 없습니다." />,
    );

    expect(html).toContain('data-report-empty-state');
    expect(html).toContain('data-report-empty-caption');
    expect(html).toContain('열린 신고가 없습니다.');
    expect(html).toContain('border-radius:4px');
  });

  it('uses the client-side create action by default in create mode', async () => {
    createAdminBoardActionMock.mockResolvedValueOnce({
      id: 11,
      depth: 1,
      parentId: null,
      pathSlug: 'new-board',
      slug: 'new-board',
      name: '새 게시판',
      isActive: true,
      sortOrder: 1,
      identityMode: 'NICKNAME',
      readRule: 'PUBLIC',
      writeRule: 'VERIFIED_MEMBER',
      boardTopAd: false,
      boardListMiddleAd: false,
      postTopAd: false,
      postBottomAd: false,
    });

    const submitAction = resolveSubmitAction({
      mode: 'create',
      initialBoard: undefined,
      editSlug: undefined,
    });

    await submitAction({
      name: '새 게시판',
      slug: 'new-board',
      depth: 1,
      parentId: null,
      isActive: true,
      sortOrder: 1,
      identityMode: 'NICKNAME',
      readRule: 'PUBLIC',
      writeRule: 'VERIFIED_MEMBER',
      boardTopAd: false,
      boardListMiddleAd: false,
      postTopAd: false,
      postBottomAd: false,
    });

    expect(createAdminBoardActionMock).toHaveBeenCalledWith({
      name: '새 게시판',
      slug: 'new-board',
      depth: 1,
      parentId: null,
      isActive: true,
      sortOrder: 1,
      identityMode: 'NICKNAME',
      readRule: 'PUBLIC',
      writeRule: 'VERIFIED_MEMBER',
      boardTopAd: false,
      boardListMiddleAd: false,
      postTopAd: false,
      postBottomAd: false,
    });
  });

  it('uses the client-side update action by default in edit mode', async () => {
    updateAdminBoardActionMock.mockResolvedValueOnce({
      id: 2,
      depth: 2,
      parentId: 1,
      pathSlug: 'community/hobby',
      slug: 'hobby',
      name: '취미',
      isActive: true,
      sortOrder: 2,
      identityMode: 'NICKNAME',
      readRule: 'PUBLIC',
      writeRule: 'VERIFIED_MEMBER',
      boardTopAd: true,
      boardListMiddleAd: false,
      postTopAd: true,
      postBottomAd: false,
    });

    const submitAction = resolveSubmitAction({
      mode: 'edit',
      initialBoard: undefined,
      editSlug: 'community/hobby',
    });

    await submitAction({
      name: '취미',
      sortOrder: 2,
      isActive: true,
      identityMode: 'NICKNAME',
      readRule: 'PUBLIC',
      writeRule: 'VERIFIED_MEMBER',
      boardTopAd: true,
      boardListMiddleAd: false,
      postTopAd: true,
      postBottomAd: false,
    });

    expect(updateAdminBoardActionMock).toHaveBeenCalledWith('community/hobby', {
      name: '취미',
      sortOrder: 2,
      isActive: true,
      identityMode: 'NICKNAME',
      readRule: 'PUBLIC',
      writeRule: 'VERIFIED_MEMBER',
      boardTopAd: true,
      boardListMiddleAd: false,
      postTopAd: true,
      postBottomAd: false,
    });
  });
});

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => data,
  } as Response;
}
