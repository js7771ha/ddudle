import Link from 'next/link';
import { AuthPageShell } from '../../components/auth/auth-page-shell';
import { RegisterForm } from '../../components/forms/register-form';

export default function RegisterPage() {
  return (
    <main>
      <AuthPageShell
        eyebrow="시작하기"
        title="회원가입"
        description="가입 후 로그인하고 이메일 인증을 완료하면 글쓰기를 시작할 수 있습니다."
        showBrandPanel={false}
        sideTitle="가입 후 인증 절차를 한 번에 안내"
        sideDescription="계정 생성부터 로그인, 이메일 인증까지 이어지는 흐름을 먼저 보여줘서 첫 방문자가 다음 단계를 바로 이해할 수 있게 합니다."
        sideItems={['1. 계정 생성', '2. 로그인', '3. 이메일 인증']}
        footer={
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '13px' }}>
            이미 계정이 있나요? <Link href="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>로그인</Link>
          </p>
        }
      >
        <RegisterForm />
      </AuthPageShell>
    </main>
  );
}
