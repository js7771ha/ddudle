import Link from 'next/link';
import { MobileLoginForm } from '../../components/forms/mobile-login-form';

export default function LoginPage() {
  return (
    <section style={pageStyle}>
      <header style={headerStyle}>
        <p style={eyebrowStyle}>회원</p>
        <h1 style={titleStyle}>로그인</h1>
        <p style={descriptionStyle}>모바일에서 빠르게 계정에 접근할 수 있도록 최소 입력 흐름만 먼저 제공합니다.</p>
      </header>

      <section style={cardStyle}>
        <MobileLoginForm />
      </section>

      <p style={linkTextStyle}>
        아직 계정이 없다면 <Link href="/register" style={linkStyle}>회원가입</Link>
      </p>
    </section>
  );
}

const pageStyle = {
  display: 'grid',
  gap: '16px',
} satisfies React.CSSProperties;

const headerStyle = {
  display: 'grid',
  gap: '8px',
} satisfies React.CSSProperties;

const eyebrowStyle = {
  margin: 0,
  fontSize: '13px',
  color: '#475467',
} satisfies React.CSSProperties;

const titleStyle = {
  margin: 0,
  fontSize: '28px',
} satisfies React.CSSProperties;

const descriptionStyle = {
  margin: 0,
  color: '#667085',
  lineHeight: 1.6,
} satisfies React.CSSProperties;

const cardStyle = {
  padding: '18px 16px',
  borderRadius: '18px',
  background: '#ffffff',
  boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
} satisfies React.CSSProperties;

const linkTextStyle = {
  margin: 0,
  color: '#475467',
} satisfies React.CSSProperties;

const linkStyle = {
  color: '#1d4ed8',
  fontWeight: 700,
} satisfies React.CSSProperties;
