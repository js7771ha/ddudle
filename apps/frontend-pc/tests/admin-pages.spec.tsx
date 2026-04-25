import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminHomePage from '../app/admin/page';
import AdminReportsPage from '../app/admin/reports/page';
import { getSessionUser } from '../lib/auth';

const { cookiesMock, fetchMock } = vi.hoisted(() => ({
  cookiesMock: vi.fn(),
  fetchMock: vi.fn<typeof fetch>(),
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

describe('admin SSR pages', () => {
  const getSessionUserMock = vi.mocked(getSessionUser);

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    getSessionUserMock.mockReset();
    cookiesMock.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    delete process.env.INTERNAL_API_BASE_URL;
  });

  it('renders the admin home dashboard with summary cards and quick entry links', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 'admin-1',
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
  });

  it('renders the admin reports page from the live reports API response', async () => {
    getSessionUserMock.mockResolvedValueOnce({
      id: 'admin-1',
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
            id: 'report-1',
            targetType: 'POST',
            targetId: 'post-1',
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
    expect(html).toContain('신고 검토');
    expect(html).toContain('POST');
    expect(html).toContain('post-1');
    expect(html).toContain('spam');
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/admin/reports', {
      cache: 'no-store',
      headers: {
        cookie: 'ddudle_session=opaque-session',
      },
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
