import Link from 'next/link';
import { VerifyEmailForm } from '../../components/forms/verify-email-form';
import { getSessionUser } from '../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function VerifyEmailPage() {
  const user = await getSessionUser();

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

  return (
    <main>
      <h1>이메일 인증</h1>
      <p>{user.nickname} 님의 인증 상태를 완료 처리합니다.</p>
      <VerifyEmailForm />
    </main>
  );
}
