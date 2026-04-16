import Link from 'next/link';
import type { SessionStatus } from '../../lib/auth';

type AuthGateMessageProps = {
  status: Exclude<SessionStatus, 'active'>;
};

export function AuthGateMessage({ status }: AuthGateMessageProps) {
  if (status === 'suspended') {
    return (
      <section aria-live="polite">
        <h2>작성 권한이 제한되었습니다.</h2>
        <p>정지 상태에서는 글과 댓글을 작성할 수 없습니다. 운영팀 안내를 확인해 주세요.</p>
      </section>
    );
  }

  return (
    <section aria-live="polite">
      <h2>이메일 인증 후 작성 가능</h2>
      <p>회원 확인이 끝나면 글과 댓글을 작성할 수 있습니다.</p>
      <p>
        <Link href="/verify-email">이메일 인증 진행하기</Link>
      </p>
    </section>
  );
}
