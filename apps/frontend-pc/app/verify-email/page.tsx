import Link from 'next/link';
import { VerifyEmailForm } from '../../components/forms/verify-email-form';
import { getSessionUser } from '../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getSessionUser();
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const tokenValue = resolvedSearchParams?.token;
  const token = Array.isArray(tokenValue) ? tokenValue[0] : tokenValue;

  if (!user) {
    return (
      <main>
        <h1>이메일 인증</h1>
        <p>인증 상태를 확인하려면 먼저 로그인해 주세요.</p>
        <p>
          <Link href="/login">로그인으로 이동</Link>
        </p>
      </main>
    );
  }

  if (user.status === 'active') {
    return (
      <main>
        <h1>이메일 인증 완료</h1>
        <p>이제 글쓰기와 댓글 작성이 가능합니다.</p>
        <p>
          <Link href="/mypage">마이페이지로 이동</Link>
        </p>
      </main>
    );
  }

  if (!token) {
    return (
      <main>
        <h1>이메일 인증</h1>
        <p>인증 링크에 포함된 토큰이 필요합니다. 이메일에서 다시 열어 주세요.</p>
      </main>
    );
  }

  return (
    <main>
      <h1>이메일 인증</h1>
      <p>{user.nickname} 님의 이메일 인증을 완료합니다.</p>
      <VerifyEmailForm token={token} />
    </main>
  );
}
