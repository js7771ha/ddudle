import Link from 'next/link';
import { LoginForm } from '../../components/forms/login-form';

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
      <h1>로그인</h1>
      <p>이메일 인증이 끝난 회원만 글과 댓글을 작성할 수 있습니다.</p>
      <LoginForm verifyToken={verifyToken} />
      <p>
        계정이 없나요? <Link href="/register">회원가입</Link>
      </p>
    </main>
  );
}
