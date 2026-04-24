import Link from 'next/link';

const featuredBoards = [
  { id: 'free', name: '자유 게시판', summary: '지금 가장 빠르게 올라오는 공개 글' },
  { id: 'hot', name: '실시간 화제', summary: '짧게 훑는 인기 게시글 모음' },
];

export default async function HomePage() {
  return (
    <section style={{ display: 'grid', gap: '16px' }}>
      <header
        style={{
          padding: '20px',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, #0f172a, #1d4ed8)',
          color: '#f8fafc',
        }}
      >
        <p style={{ margin: 0, fontSize: '13px', opacity: 0.8 }}>모바일 공개 홈</p>
        <h1 style={{ margin: '8px 0 10px', fontSize: '28px', lineHeight: 1.1 }}>홈</h1>
        <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.6 }}>
          손안에서 빠르게 읽는 떠들 공개 피드
        </p>
      </header>

      <section style={{ display: 'grid', gap: '12px' }}>
        {featuredBoards.map((board) => (
          <Link
            key={board.id}
            href={`/board/${board.id}`}
            style={{
              display: 'grid',
              gap: '6px',
              padding: '18px 16px',
              borderRadius: '18px',
              background: '#ffffff',
              color: 'inherit',
              textDecoration: 'none',
              boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
            }}
          >
            <strong style={{ fontSize: '17px' }}>{board.name}</strong>
            <span style={{ color: '#475467', fontSize: '14px' }}>{board.summary}</span>
          </Link>
        ))}
      </section>
    </section>
  );
}
