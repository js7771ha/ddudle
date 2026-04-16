import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionUser } from '../lib/auth';
import { AuthGateMessage } from '../components/forms/auth-gate-message';
import MyPage from '../app/mypage/page';
import WritePage from '../app/write/[boardSlug]/page';
import { getSessionUser } from '../lib/auth';

vi.mock('../lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/auth')>();

  return {
    ...actual,
    getSessionUser: vi.fn(),
  };
});

describe('auth guards', () => {
  const getSessionUserMock = vi.mocked(getSessionUser);

  beforeEach(() => {
    getSessionUserMock.mockReset();
  });

  it('asks unverified users to verify email before writing', () => {
    const html = renderToStaticMarkup(
      createElement(AuthGateMessage, { status: 'pending_verification' }),
    );

    expect(html).toContain('이메일 인증 후 작성 가능');
  });

  it('prompts anonymous visitors to log in before opening the write page', async () => {
    getSessionUserMock.mockResolvedValueOnce(null);

    const html = renderToStaticMarkup(
      await WritePage({
        params: Promise.resolve({ boardSlug: 'free' }),
      }),
    );

    expect(html).toContain('로그인 후 글을 작성할 수 있습니다.');
    expect(html).toContain('/login');
  });

  it('blocks pending members from the write page until verification completes', async () => {
    getSessionUserMock.mockResolvedValueOnce(createSessionUser({ status: 'pending_verification' }));

    const html = renderToStaticMarkup(
      await WritePage({
        params: Promise.resolve({ boardSlug: 'free' }),
      }),
    );

    expect(html).toContain('이메일 인증 후 작성 가능');
    expect(html).not.toContain('게시글 작성');
  });

  it('renders the mypage summary for an authenticated member', async () => {
    getSessionUserMock.mockResolvedValueOnce(
      createSessionUser({
        nickname: 'writer',
        status: 'active',
        permissions: ['board.manage'],
      }),
    );

    const html = renderToStaticMarkup(await MyPage());

    expect(html).toContain('writer');
    expect(html).toContain('활동 중');
    expect(html).toContain('/verify-email');
  });
});

function createSessionUser(overrides: Partial<SessionUser> = {}): SessionUser {
  return {
    id: 'user-1',
    nickname: 'member',
    status: 'active',
    permissions: [],
    ...overrides,
  };
}
