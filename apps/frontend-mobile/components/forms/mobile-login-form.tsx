'use client';

export function MobileLoginForm() {
  return (
    <form style={formStyle}>
      <label style={fieldStyle}>
        <span>이메일</span>
        <input
          type="email"
          name="email"
          placeholder="member@ddudle.com"
          autoComplete="email"
          style={inputStyle}
        />
      </label>
      <label style={fieldStyle}>
        <span>비밀번호</span>
        <input
          type="password"
          name="password"
          placeholder="비밀번호를 입력하세요"
          autoComplete="current-password"
          style={inputStyle}
        />
      </label>
      <button type="submit" style={buttonStyle}>로그인</button>
    </form>
  );
}

const formStyle = {
  display: 'grid',
  gap: '12px',
} satisfies React.CSSProperties;

const fieldStyle = {
  display: 'grid',
  gap: '6px',
  fontSize: '14px',
  color: '#344054',
} satisfies React.CSSProperties;

const inputStyle = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: '14px',
  border: '1px solid #d0d5dd',
  fontSize: '16px',
  background: '#ffffff',
} satisfies React.CSSProperties;

const buttonStyle = {
  padding: '14px 16px',
  borderRadius: '14px',
  border: 'none',
  background: '#1d4ed8',
  color: '#f8fafc',
  fontSize: '16px',
  fontWeight: 700,
} satisfies React.CSSProperties;
