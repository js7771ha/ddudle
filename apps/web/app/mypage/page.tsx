import Link from 'next/link';
import { getSessionStatusLabel, getSessionUser } from '../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function MyPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <main>
        <h1>마이페이지</h1>
        <p>로그인한 회원만 계정 상태를 확인할 수 있습니다.</p>
        <p>
          <Link href="/login">로그인으로 이동</Link>
        </p>
      </main>
    );
  }

  return (
    <main>
      <h1>마이페이지</h1>
      <dl>
        <div>
          <dt>닉네임</dt>
          <dd>{user.nickname}</dd>
        </div>
        <div>
          <dt>회원 상태</dt>
          <dd>{getSessionStatusLabel(user.status)}</dd>
        </div>
        <div>
          <dt>권한 코드</dt>
          <dd>{user.permissions.length > 0 ? user.permissions.join(', ') : '일반 회원'}</dd>
        </div>
      </dl>
      <p>
        <Link href="/verify-email">이메일 인증 상태 확인</Link>
      </p>
      {user.status === 'active' ? (
        <p>
          <Link href="/write/free">자유 게시판에 글쓰기</Link>
        </p>
      ) : null}
    </main>
  );
}
