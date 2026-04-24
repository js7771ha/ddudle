import Link from 'next/link';
import { getSessionStatusLabel, getSessionUser } from '../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function MyPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <main>
        <header style={{ marginBottom: '24px', borderBottom: '2px solid var(--primary)', paddingBottom: '12px' }}>
          <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 800, marginBottom: '8px' }}>프로필</div>
          <h1 style={{ fontSize: '26px', fontWeight: 900, margin: '0 0 8px 0', letterSpacing: '-1px' }}>마이페이지</h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>로그인한 회원만 계정 상태를 확인할 수 있습니다.</p>
        </header>
        <section style={{ background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '10px', padding: '24px' }}>
          <p style={{ margin: 0 }}>
            <Link href="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>로그인으로 이동</Link>
          </p>
        </section>
      </main>
    );
  }

  return (
    <main>
      <header style={{ marginBottom: '24px', borderBottom: '2px solid var(--primary)', paddingBottom: '12px' }}>
        <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 800, marginBottom: '8px' }}>프로필</div>
        <h1 style={{ fontSize: '26px', fontWeight: 900, margin: '0 0 8px 0', letterSpacing: '-1px' }}>마이페이지</h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>회원 상태와 사용 가능한 기능을 한 번에 확인합니다.</p>
      </header>
      <section style={{ background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '10px', padding: '24px', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
        <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: '140px minmax(0, 1fr)', rowGap: '14px', columnGap: '12px' }}>
          <dt style={{ fontWeight: 800, color: 'var(--text-secondary)' }}>닉네임</dt>
          <dd style={{ margin: 0, fontWeight: 700 }}>{user.nickname}</dd>
          <dt style={{ fontWeight: 800, color: 'var(--text-secondary)' }}>회원 상태</dt>
          <dd style={{ margin: 0 }}>{getSessionStatusLabel(user.status)}</dd>
          <dt style={{ fontWeight: 800, color: 'var(--text-secondary)' }}>권한 코드</dt>
          <dd style={{ margin: 0 }}>{user.permissions.length > 0 ? user.permissions.join(', ') : '일반 회원'}</dd>
        </dl>
      </section>
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '20px' }}>
        <Link href="/verify-email" className="btn-primary">
          이메일 인증 상태 확인
        </Link>
        {user.status === 'active' ? (
          <Link href="/write/free" className="btn-primary" style={{ backgroundColor: 'var(--popular)' }}>
            익명게시판에 글쓰기
          </Link>
        ) : null}
      </div>
    </main>
  );
}
