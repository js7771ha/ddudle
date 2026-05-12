import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import LoginPage from '../app/login/page';
import RegisterPage from '../app/register/page';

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

vi.mock('../components/forms/login-form', () => ({
  LoginForm: ({ verifyToken }: { verifyToken?: string }) => (
    <div data-login-form-token={verifyToken ?? ''}>
      mocked-login-form
    </div>
  ),
}));

describe('auth pages', () => {
  it('renders the streamlined login shell without a brand panel or page-specific ad slots', async () => {
    const html = renderToStaticMarkup(
      await LoginPage({
        searchParams: Promise.resolve({}),
      }),
    );

    expect(html).toContain('data-auth-shell="true"');
    expect(html).toContain('data-auth-shell-panel="form"');
    expect(html).not.toContain('data-auth-shell-panel="brand"');
    expect(html).not.toContain('검증 회원 커뮤니티에 다시 입장');
    expect(html).toContain('로그인');
    expect(html).not.toContain('login-top');
    expect(html).not.toContain('login-bottom');
    expect(html).toMatch(/<h1[^>]*>로그인<\/h1>/);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
  });

  it('forwards verifyToken search params into the login form', async () => {
    const html = renderToStaticMarkup(
      await LoginPage({
        searchParams: Promise.resolve({ verifyToken: 'artifact-token' }),
      }),
    );

    expect(html).toContain('data-login-form-token="artifact-token"');
  });

  it('renders the premium register shell with verification flow guidance', () => {
    const html = renderToStaticMarkup(<RegisterPage />);

    expect(html).toContain('data-auth-shell="true"');
    expect(html).toContain('data-auth-shell-panel="form"');
    expect(html).not.toContain('data-auth-shell-panel="brand"');
    expect(html).toContain('회원가입');
    expect(html).not.toContain('GET VERIFIED');
    expect(html).toContain('href="/login"');
    expect(html).toMatch(/<h1[^>]*>회원가입<\/h1>/);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
  });
});
