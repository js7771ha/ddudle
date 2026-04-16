import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionUser } from '../lib/auth';
import { AuthGateMessage } from '../components/forms/auth-gate-message';
import MyPage from '../app/mypage/page';
import WritePage from '../app/write/[boardSlug]/page';
import { getSessionUser } from '../lib/auth';
import { submitLoginRequest } from '../components/forms/login-form';
import { submitVerifyEmailRequest } from '../components/forms/verify-email-form';

vi.mock('../lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/auth')>();

  return {
    ...actual,
    getSessionUser: vi.fn(),
  };
});

const fetchMock = vi.fn<typeof fetch>();
const cookiesMock = vi.fn();

vi.mock('next/headers', () => ({
  cookies: cookiesMock,
}));

describe('auth guards', () => {
  const getSessionUserMock = vi.mocked(getSessionUser);

  beforeEach(() => {
    getSessionUserMock.mockReset();
    fetchMock.mockReset();
    cookiesMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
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

  it('forwards cookies to auth/me with no-store server fetch options', async () => {
    const actualModule = await vi.importActual<typeof import('../lib/auth')>('../lib/auth');
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    cookiesMock.mockResolvedValue({
      getAll: () => [
        { name: 'ddudle_session', value: 'opaque-session' },
        { name: 'other', value: '1' },
      ],
    });
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        id: 'user-1',
        nickname: 'member',
        status: 'active',
        permissions: [],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const user = await actualModule.getSessionUser();

    expect(user).toEqual({
      id: 'user-1',
      nickname: 'member',
      status: 'active',
      permissions: [],
    });
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/auth/me', {
      cache: 'no-store',
      headers: {
        cookie: 'ddudle_session=opaque-session; other=1',
      },
    });
  });

  it('sends the login request with credentials included and JSON body', async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }));

    await submitLoginRequest(fetchMock, {
      email: 'member@example.com',
      password: 'Password123!',
    });

    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        email: 'member@example.com',
        password: 'Password123!',
      }),
    });
  });

  it('sends the verification artifact when requesting email verification', async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }));

    await submitVerifyEmailRequest(fetchMock, 'artifact-token');

    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/auth/verify-email', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        token: 'artifact-token',
      }),
    });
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

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    json: async () => data,
  } as Response;
}
