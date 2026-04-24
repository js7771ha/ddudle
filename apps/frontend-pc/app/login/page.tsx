import Link from 'next/link';
import { LoginForm } from '../../components/forms/login-form';
import { AdSlot } from '../../components/ad-slot';

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const verifyTokenValue = resolvedSearchParams?.verifyToken;
  const verifyToken = Array.isArray(verifyTokenValue) ? verifyTokenValue[0] : verifyTokenValue;

  return (
    <main>
      <header style={{ marginBottom: '24px', borderBottom: '2px solid var(--primary)', paddingBottom: '12px' }}>
        <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 800, marginBottom: '8px' }}>계정</div>
        <h1 style={{ fontSize: '26px', fontWeight: 900, margin: '0 0 8px 0', letterSpacing: '-1px' }}>로그인</h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
          이메일 인증이 끝난 회원만 글과 댓글을 작성할 수 있습니다.
        </p>
      </header>

      <AdSlot enabled={true} slotId="login-top" />

      <section
        style={{
          maxWidth: '460px',
          margin: '24px 0',
          background: 'var(--bg-main)',
          border: '1px solid var(--border)',
          borderRadius: '10px',
          padding: '24px',
          boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
        }}
      >
        <LoginForm verifyToken={verifyToken} />
      </section>

      <p style={{ marginTop: '14px', color: 'var(--text-secondary)', fontSize: '13px' }}>
        계정이 없나요? <Link href="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>회원가입</Link>
      </p>

      <AdSlot enabled={true} slotId="login-bottom" />
    </main>
  );
}
