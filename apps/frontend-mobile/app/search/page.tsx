import Link from 'next/link';

const quickResults = [
  { href: '/board/free', label: '자유 게시판', summary: '방금 올라온 공개 글 확인' },
  { href: '/post/free-hot', label: '인기 게시글', summary: '지금 많이 읽는 글 바로 보기' },
  { href: '/mypage', label: '내 활동', summary: '로그인 상태에서 작성 기록과 계정 상태 확인' },
];

export default function SearchPage() {
  return (
    <section style={{ display: 'grid', gap: '16px' }}>
      <header style={{ display: 'grid', gap: '8px' }}>
        <p style={{ margin: 0, fontSize: '13px', color: '#475467' }}>탐색</p>
        <h1 style={{ margin: 0, fontSize: '28px' }}>검색</h1>
        <p style={{ margin: 0, color: '#667085', lineHeight: 1.6 }}>모바일 검색 결과 화면의 기본 구조와 빠른 이동 링크를 먼저 제공합니다.</p>
      </header>

      <section style={searchCardStyle}>
        <label style={{ display: 'grid', gap: '6px' }}>
          <span style={{ fontSize: '14px', color: '#344054' }}>검색어</span>
          <input
            type="search"
            placeholder="게시판, 게시글, 작성자"
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: '14px',
              border: '1px solid #d0d5dd',
              fontSize: '16px',
            }}
          />
        </label>
      </section>

      <section style={{ display: 'grid', gap: '10px' }}>
        {quickResults.map((result) => (
          <Link key={result.href} href={result.href} style={resultStyle}>
            <strong>{result.label}</strong>
            <span style={{ color: '#475467', fontSize: '14px' }}>{result.summary}</span>
          </Link>
        ))}
      </section>
    </section>
  );
}

const searchCardStyle = {
  padding: '18px 16px',
  borderRadius: '18px',
  background: '#ffffff',
  boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
} satisfies React.CSSProperties;

const resultStyle = {
  display: 'grid',
  gap: '6px',
  padding: '16px',
  borderRadius: '18px',
  background: '#ffffff',
  color: 'inherit',
  textDecoration: 'none',
  boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
} satisfies React.CSSProperties;
