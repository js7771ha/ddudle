import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionUser } from '../lib/auth';
import { AuthGateMessage } from '../components/forms/auth-gate-message';
import MyPage from '../app/mypage/page';
import PostPage from '../app/[boardSlug]/posts/[postId]/page';
import WritePage from '../app/write/[boardSlug]/page';
import { getPublicBoardTree } from '../lib/api';
import { getSessionUser } from '../lib/auth';
import {
  LoginForm,
  getLoginSuccessRedirectPath,
  submitLoginRequest,
} from '../components/forms/login-form';
import { executeLogoutAction, submitLogoutRequest } from '../components/header-user-menu';
import {
  RegisterForm,
  getRegisterSuccessRedirectPath,
  submitRegisterRequest,
} from '../components/forms/register-form';
import { submitVerifyEmailRequest } from '../components/forms/verify-email-form';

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

vi.mock('../lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/auth')>();

  return {
    ...actual,
    getSessionUser: vi.fn(),
  };
});

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await vi.importActual<typeof import('../lib/api')>('../lib/api');

  return {
    ...actual,
    getPublicBoardTree: vi.fn(),
  };
});

const fetchMock = vi.fn<typeof fetch>();
const cookiesMock = vi.fn();

vi.mock('next/headers', () => ({
  cookies: cookiesMock,
}));

describe('auth guards', () => {
  const getSessionUserMock = vi.mocked(getSessionUser);
  const getPublicBoardTreeMock = vi.mocked(getPublicBoardTree);

  beforeEach(() => {
    getSessionUserMock.mockReset();
    getPublicBoardTreeMock.mockReset();
    getPublicBoardTreeMock.mockResolvedValue(createBoardTree());
    fetchMock.mockReset();
    cookiesMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    delete process.env.INTERNAL_API_BASE_URL;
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
    expect(html).toContain('data-write-post-form="true"');
    expect(html).toContain('data-rich-text-shell="true"');
    expect(html).toContain('simple-editor-wrapper');
    expect(html).toContain('disabled=""');
  });

  it('blocks pending members from the write page until verification completes', async () => {
    getSessionUserMock.mockResolvedValueOnce(createSessionUser({ status: 'pending_verification' }));

    const html = renderToStaticMarkup(
      await WritePage({
        params: Promise.resolve({ boardSlug: 'free' }),
      }),
    );

    expect(html).toContain('이메일 인증 후 작성 가능');
    expect(html).toContain('data-write-post-form="true"');
    expect(html).toContain('data-rich-text-shell="true"');
    expect(html).toContain('simple-editor-wrapper');
    expect(html).toContain('disabled=""');
  });

  it('renders the dense write-page chrome for active members', async () => {
    getSessionUserMock.mockResolvedValueOnce(createSessionUser({ status: 'active' }));

    const html = renderToStaticMarkup(
      await WritePage({
        params: Promise.resolve({ boardSlug: 'main-board%2Fgame%2Fleague-of-legends' }),
      }),
    );

    expect(html).toContain('data-write-page-header="true"');
    expect(html).toContain('리그 오브 레전드');
    expect(html).toContain('/main-board/game/league-of-legends');
    expect(html).toContain('data-write-post-form="true"');
    expect(html).toContain('data-write-post-actions="true"');
    expect(html).toContain('data-write-post-guidance="true"');
    expect(html).toContain('data-rich-text-shell="true"');
    expect(html).toContain('simple-editor-wrapper');
    expect(html).not.toContain('검증 회원 작성');
    expect(html).not.toContain('닉네임 공개');
    expect(html).not.toContain('전체 게시판');
    expect(html).not.toContain('메인 게시판');
    expect(html).not.toContain('게임');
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

  it('shows the comment editor on the post page for active members', async () => {
    getSessionUserMock.mockResolvedValueOnce(createSessionUser({ status: 'active' }));
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        post: {
          id: 1,
          title: '첫 글',
          contentHtml: '<h1>안녕하세요</h1>',
          createdAt: '2026-04-16T12:00:00.000Z',
          authorName: '작성자',
          imageObjectKeys: [],
          board: {
            slug: 'free',
            name: '자유 게시판',
            pathSlug: 'free',
          },
        },
        comments: [],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const html = renderToStaticMarkup(
      await PostPage({
        params: Promise.resolve({ boardSlug: 'free', postId: '1' }),
      }),
    );

    expect(html).toContain('댓글 작성');
    expect(html).not.toContain('이메일 인증 후 작성 가능');
  });

  it('shows the auth gate on the post page for pending members', async () => {
    getSessionUserMock.mockResolvedValueOnce(createSessionUser({ status: 'pending_verification' }));
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        post: {
          id: 1,
          title: '첫 글',
          contentHtml: '<h1>안녕하세요</h1>',
          createdAt: '2026-04-16T12:00:00.000Z',
          authorName: '작성자',
          imageObjectKeys: [],
          board: {
            slug: 'free',
            name: '자유 게시판',
            pathSlug: 'free',
          },
        },
        comments: [],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const html = renderToStaticMarkup(
      await PostPage({
        params: Promise.resolve({ boardSlug: 'free', postId: '1' }),
      }),
    );

    expect(html).toContain('이메일 인증 후 작성 가능');
    expect(html).toContain('/verify-email');
    expect(html).not.toContain('로그인하고 이메일 인증을 완료해야 댓글을 작성할 수 있습니다.');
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
        id: 1,
        nickname: 'member',
        status: 'active',
        permissions: [],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const user = await actualModule.getSessionUser();

    expect(user).toEqual({
      id: 1,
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

  it('defaults client-side auth requests to the proxied /api origin path', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }));

    await submitLoginRequest(fetchMock, {
      email: 'member@example.com',
      password: 'Password123!',
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', {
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

  it('renders the login form with card-style fields, full-width submit, and a stable message slot', () => {
    const html = renderToStaticMarkup(createElement(LoginForm));

    expect(html).toMatch(/<label[^>]*data-auth-field="email"[^>]*data-auth-label-layout="stacked"[^>]*>이메일<input[^>]*name="email"/);
    expect(html).toMatch(/<label[^>]*data-auth-field="password"[^>]*data-auth-label-layout="stacked"[^>]*>비밀번호<input[^>]*name="password"/);
    expect(html).toContain('<button class="btn-primary"');
    expect(html).toContain('data-auth-submit="true"');
    expect(html).toContain('data-auth-submit-width="full"');
    expect(html).toContain('style="width:100%');
    expect(html).toContain('<p aria-live="polite" data-auth-message-slot="true"');
    expect(html).toContain('min-height:24px');
    expect(html).toContain('visibility:hidden');
  });

  it('sends the logout request with credentials included', async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }));

    await submitLogoutRequest(fetchMock);

    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  });

  it('redirects signed-in members to home after a successful logout', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }));
    const push = vi.fn();
    const refresh = vi.fn();

    const result = await executeLogoutAction(fetchMock, { push, refresh });

    expect(result).toBe(true);
    expect(push).toHaveBeenCalledWith('/');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('sends the registration request and redirects into the verification-aware login flow', async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.test';
    fetchMock.mockResolvedValueOnce(jsonResponse({ verificationToken: 'artifact-token' }));

    await submitRegisterRequest(fetchMock, {
      email: 'member@example.com',
      nickname: 'member',
      password: 'Password123!',
    });

    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/auth/register', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        email: 'member@example.com',
        nickname: 'member',
        password: 'Password123!',
      }),
    });
    expect(getRegisterSuccessRedirectPath('artifact-token')).toBe('/login?verifyToken=artifact-token');
  });

  it('renders the register form with card-style fields, full-width submit, and a stable message slot', () => {
    const html = renderToStaticMarkup(createElement(RegisterForm));

    expect(html).toMatch(/<label[^>]*data-auth-field="email"[^>]*data-auth-label-layout="stacked"[^>]*>이메일<input[^>]*name="email"/);
    expect(html).toMatch(/<label[^>]*data-auth-field="nickname"[^>]*data-auth-label-layout="stacked"[^>]*>닉네임<input[^>]*name="nickname"/);
    expect(html).toMatch(/<label[^>]*data-auth-field="password"[^>]*data-auth-label-layout="stacked"[^>]*>비밀번호<input[^>]*name="password"/);
    expect(html).toContain('<button class="btn-primary"');
    expect(html).toContain('data-auth-submit="true"');
    expect(html).toContain('data-auth-submit-width="full"');
    expect(html).toContain('style="width:100%');
    expect(html).toContain('<p aria-live="polite" data-auth-message-slot="true"');
    expect(html).toContain('min-height:24px');
    expect(html).toContain('visibility:hidden');
  });

  it('routes successful login into email verification when a carried token exists', () => {
    expect(getLoginSuccessRedirectPath('artifact-token')).toBe(
      '/verify-email?token=artifact-token',
    );
    expect(getLoginSuccessRedirectPath()).toBe('/mypage');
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
    id: 1,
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

function createBoardTree() {
  return {
    items: [
      {
        id: 1,
        slug: 'main-board',
        name: '메인 게시판',
        depth: 1 as const,
        pathSlug: 'main-board',
        children: [
          {
            id: 2,
            slug: 'game',
            name: '게임',
            depth: 2 as const,
            pathSlug: 'main-board/game',
            children: [
              {
                id: 3,
                slug: 'league-of-legends',
                name: '리그 오브 레전드',
                depth: 3 as const,
                pathSlug: 'main-board/game/league-of-legends',
                children: [],
              },
            ],
          },
        ],
      },
      {
        id: 4,
        slug: 'free',
        name: '자유게시판',
        depth: 1 as const,
        pathSlug: 'free',
        children: [],
      },
    ],
  };
}
