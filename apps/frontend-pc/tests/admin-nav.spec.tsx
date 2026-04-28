import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionUser } from '../lib/auth';
import { AdminNav } from '../components/admin/admin-nav';
import { AdminShell } from '../components/admin/admin-shell';
import AdminLayout from '../app/admin/layout';
import AdminBoardsPage from '../app/admin/boards/page';
import { getSessionUser } from '../lib/auth';
import { fetchAdminJson } from '../components/admin/admin-api';
import { notFound } from 'next/navigation';

vi.mock('../lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/auth')>();

  return {
    ...actual,
    getSessionUser: vi.fn(),
  };
});

vi.mock('../components/admin/admin-api', () => ({
  fetchAdminJson: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

describe('admin nav', () => {
  const getSessionUserMock = vi.mocked(getSessionUser);
  const fetchAdminJsonMock = vi.mocked(fetchAdminJson);
  const notFoundMock = vi.mocked(notFound);

  beforeEach(() => {
    getSessionUserMock.mockReset();
    fetchAdminJsonMock.mockReset();
    notFoundMock.mockClear();
  });

  it('only shows entries allowed by permission', () => {
    const html = renderToStaticMarkup(
      createElement(AdminNav, {
        permissions: ['board.manage'],
        currentPath: '/admin/boards',
      }),
    );

    expect(html).toContain('data-admin-nav');
    expect(html).toContain('data-admin-nav-item-active');
    expect(html).toContain('게시판 관리');
    expect(html).toContain('href="/admin/boards"');
    expect(html).not.toContain('회원 관리');
    expect(html).not.toContain('신고 검토');
    expect(html).not.toContain('광고 정책');
  });

  it('shows every admin section granted to the operator', () => {
    const html = renderToStaticMarkup(
      createElement(AdminNav, {
        permissions: ['member.manage', 'moderation.manage', 'ads.manage'],
        currentPath: '/admin/reports',
      }),
    );

    expect(html).not.toContain('게시판 관리');
    expect(html).toContain('회원 관리');
    expect(html).toContain('신고 검토');
    expect(html).toContain('광고 정책');
    expect(html.match(/data-admin-nav-item-active/g)).toHaveLength(1);
    expect(html).toMatch(/data-admin-nav-item-active="true"[^>]*>.*href="\/admin\/reports"/);
    expect(html).toContain('aria-current="page"');
  });

  it('keeps the boards nav item active on nested board routes', () => {
    const html = renderToStaticMarkup(
      createElement(AdminNav, {
        permissions: ['board.manage'],
        currentPath: '/admin/boards/new',
      }),
    );

    expect(html).toMatch(/data-admin-nav-item-active="true"[^>]*>.*href="\/admin\/boards"/);
    expect(html).toContain('aria-current="page"');
  });

  it('renders the admin shell frame markers around the nav and content canvas', () => {
    const html = renderToStaticMarkup(
      createElement(AdminShell, {
        permissions: ['board.manage', 'member.manage'],
        currentPath: '/admin/members',
        children: createElement('div', undefined, 'admin body'),
      }),
    );

    expect(html).toContain('data-admin-shell');
    expect(html).toContain('data-admin-sidebar');
    expect(html).toContain('data-admin-content');
    expect(html).toContain('data-admin-nav');
    expect(html).toMatch(/data-admin-nav-item-active="true"[^>]*>.*href="\/admin\/members"/);
    expect(html).toContain('admin body');
  });

  it('sends anonymous visitors to notFound from the admin layout', async () => {
    getSessionUserMock.mockResolvedValueOnce(null);

    await expect(
      AdminLayout({
        children: createElement('div', undefined, 'admin'),
      }),
    ).rejects.toThrow('NEXT_NOT_FOUND');

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it('blocks active members without board permissions from the board admin hub page', async () => {
    getSessionUserMock.mockResolvedValueOnce(createSessionUser({
      permissions: ['member.manage'],
    }));

    await expect(AdminBoardsPage()).rejects.toThrow('NEXT_NOT_FOUND');

    expect(fetchAdminJsonMock).not.toHaveBeenCalled();
    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it('renders admin shell SSR markers from the admin layout', async () => {
    getSessionUserMock.mockResolvedValueOnce(createSessionUser({
      permissions: ['board.manage'],
    }));

    const html = renderToStaticMarkup(
      await AdminLayout({
        children: createElement('div', undefined, 'admin body'),
      }),
    );

    expect(html).toContain('data-admin-shell');
    expect(html).toContain('data-admin-sidebar');
    expect(html).toContain('data-admin-content');
  });

  it('관리자 레이아웃이 공개 chrome 숨김 규칙을 주입한다', async () => {
    getSessionUserMock.mockResolvedValueOnce(createSessionUser({
      permissions: ['board.manage'],
    }));

    const html = renderToStaticMarkup(
      await AdminLayout({
        children: createElement('div', undefined, 'admin body'),
      }),
    );

    expect(html).toContain('#global-top-leaderboard-shell');
    expect(html).toContain('display: none');
    expect(html).toContain('.sidebar-right');
    expect(html).toContain('.app-container');
    expect(html).toContain('grid-template-columns: 1fr');
  });
});

function createSessionUser(overrides: Partial<SessionUser> = {}): SessionUser {
  return {
    id: 'user-1',
    nickname: 'operator',
    status: 'active',
    permissions: [],
    ...overrides,
  };
}
