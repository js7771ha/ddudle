import Link from 'next/link';
import { hasMobileAdminConsoleAccess } from '../../lib/admin';
import { getSessionUser } from '../../lib/auth';

export default async function AdminPage() {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasMobileAdminConsoleAccess(user.permissions)) {
    return <main>접근 권한이 없습니다.</main>;
  }

  return (
    <main style={{ display: 'grid', gap: '16px' }}>
      <header style={{ display: 'grid', gap: '8px' }}>
        <p style={{ margin: 0, fontSize: '13px', color: '#475467' }}>관리자</p>
        <h1 style={{ margin: 0, fontSize: '28px' }}>모바일 관리자 대시보드</h1>
        <p style={{ margin: 0, color: '#667085' }}>{user.nickname} 계정으로 운영 현황을 확인합니다.</p>
      </header>

      <section style={cardStyle}>
        <strong>빠른 진입</strong>
        <ul style={listStyle}>
          <li>회원 상태 확인</li>
          <li>게시판 운영 체크</li>
          <li>모바일 대응 점검</li>
        </ul>
      </section>

      <p style={{ margin: 0 }}>
        <Link href="/mypage" style={{ color: '#1d4ed8', fontWeight: 700 }}>마이페이지로 돌아가기</Link>
      </p>
    </main>
  );
}

const cardStyle = {
  padding: '18px 16px',
  borderRadius: '18px',
  background: '#ffffff',
  boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
} satisfies React.CSSProperties;

const listStyle = {
  margin: '10px 0 0',
  paddingLeft: '18px',
  display: 'grid',
  gap: '6px',
} satisfies React.CSSProperties;
