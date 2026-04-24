import Link from 'next/link';

export default function RegisterPage() {
  return (
    <section style={pageStyle}>
      <header style={headerStyle}>
        <p style={eyebrowStyle}>회원</p>
        <h1 style={titleStyle}>회원가입</h1>
        <p style={descriptionStyle}>모바일 회원가입 흐름은 핵심 입력만 우선 노출하고, 세부 검증은 다음 단계에서 연결합니다.</p>
      </header>

      <section style={cardStyle}>
        <ul style={listStyle}>
          <li>이메일과 닉네임 입력</li>
          <li>비밀번호 생성</li>
          <li>가입 후 이메일 인증 안내</li>
        </ul>
      </section>

      <p style={linkTextStyle}>
        이미 가입했다면 <Link href="/login" style={linkStyle}>로그인</Link>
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

const listStyle = {
  margin: 0,
  paddingLeft: '18px',
  display: 'grid',
  gap: '8px',
  color: '#344054',
} satisfies React.CSSProperties;

const linkTextStyle = {
  margin: 0,
  color: '#475467',
} satisfies React.CSSProperties;

const linkStyle = {
  color: '#1d4ed8',
  fontWeight: 700,
} satisfies React.CSSProperties;
