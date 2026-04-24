import Link from 'next/link';
import { RegisterForm } from '../../components/forms/register-form';

export default function RegisterPage() {
  return (
    <main>
      <h1>회원가입</h1>
      <p>가입 후 로그인하고 이메일 인증을 완료하면 글쓰기를 시작할 수 있습니다.</p>
      <RegisterForm />
      <p>
        이미 계정이 있나요? <Link href="/login">로그인</Link>
      </p>
    </main>
  );
}
