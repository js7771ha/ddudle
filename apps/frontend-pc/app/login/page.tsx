import Link from 'next/link';
import { AuthPageShell } from '../../components/auth/auth-page-shell';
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
      <AuthPageShell
        eyebrow="계정"
        title="로그인"
        description="가입한 이메일로 로그인하고 인증 상태를 이어서 확인하세요."
        showBrandPanel={false}
        sideEyebrow="WELCOME BACK"
        sideTitle="검증 회원 커뮤니티에 다시 입장"
        sideDescription="이메일 인증을 마친 회원만 글과 댓글을 작성할 수 있다는 규칙을 자연스럽게 안내합니다."
        sideItems={[
          '인증 회원만 적극 참여 가능',
          '로그인 후 마이페이지 이동',
          '이메일 인증 상태 재확인 가능',
        ]}
        footer={
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '13px' }}>
            계정이 없나요? <Link href="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>회원가입</Link>
          </p>
        }
      >
        <LoginForm verifyToken={verifyToken} />
      </AuthPageShell>
    </main>
  );
}
