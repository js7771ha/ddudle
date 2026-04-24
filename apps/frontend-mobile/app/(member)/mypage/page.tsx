import Link from 'next/link';
import { hasMobileAdminConsoleAccess } from '../../../lib/admin';
import { getSessionUser } from '../../../lib/auth';

export default async function MyPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <main style={{ display: 'grid', gap: '12px' }}>
        <h1 style={{ margin: 0, fontSize: '28px' }}>마이페이지</h1>
        <p style={{ margin: 0, color: '#667085' }}>로그인이 필요합니다.</p>
        <p style={{ margin: 0 }}>
          <Link href="/login" style={{ color: '#1d4ed8', fontWeight: 700 }}>로그인으로 이동</Link>
        </p>
      </main>
    );
  }

  const canAccessAdmin = hasMobileAdminConsoleAccess(user.permissions);

  return (
    <main style={{ display: 'grid', gap: '16px' }}>
      <header style={{ display: 'grid', gap: '8px' }}>
        <p style={{ margin: 0, fontSize: '13px', color: '#475467' }}>회원</p>
        <h1 style={{ margin: 0, fontSize: '28px' }}>마이페이지</h1>
        <p style={{ margin: 0, color: '#667085', lineHeight: 1.6 }}>모바일에서 계정 상태와 이동 가능한 기능을 한 번에 확인합니다.</p>
      </header>

      <section style={cardStyle}>
        <dl style={detailGridStyle}>
          <dt style={labelStyle}>닉네임</dt>
          <dd style={valueStyle}>{user.nickname}</dd>
          <dt style={labelStyle}>상태</dt>
          <dd style={valueStyle}>{user.status}</dd>
          <dt style={labelStyle}>권한</dt>
          <dd style={valueStyle}>{user.permissions.length > 0 ? user.permissions.join(', ') : '일반 회원'}</dd>
        </dl>
      </section>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <Link href="/write/free" style={primaryLinkStyle}>글쓰기</Link>
        {canAccessAdmin ? <Link href="/admin" style={secondaryLinkStyle}>관리자</Link> : null}
      </div>
    </main>
  );
}

const cardStyle = {
  padding: '18px 16px',
  borderRadius: '18px',
  background: '#ffffff',
  boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
} satisfies React.CSSProperties;

const detailGridStyle = {
  margin: 0,
  display: 'grid',
  gridTemplateColumns: '80px 1fr',
  rowGap: '10px',
} satisfies React.CSSProperties;

const labelStyle = {
  fontWeight: 700,
  color: '#475467',
} satisfies React.CSSProperties;

const valueStyle = {
  margin: 0,
  color: '#101828',
} satisfies React.CSSProperties;

const primaryLinkStyle = {
  padding: '10px 14px',
  borderRadius: '999px',
  background: '#1d4ed8',
  color: '#f8fafc',
  textDecoration: 'none',
  fontWeight: 700,
} satisfies React.CSSProperties;

const secondaryLinkStyle = {
  padding: '10px 14px',
  borderRadius: '999px',
  background: '#e2e8f0',
  color: '#0f172a',
  textDecoration: 'none',
  fontWeight: 700,
} satisfies React.CSSProperties;
