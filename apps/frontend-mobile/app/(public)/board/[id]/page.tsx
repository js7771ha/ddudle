import Link from 'next/link';

type BoardPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const boardSummaries: Record<string, { title: string; excerpt: string }> = {
  free: {
    title: 'hello title match',
    excerpt: '모바일에서도 가볍게 훑는 공개 게시판 요약입니다.',
  },
  hot: {
    title: '지금 떠오르는 글',
    excerpt: '가장 빠르게 확인할 수 있는 인기 스레드입니다.',
  },
};

export default async function BoardPage({ params }: BoardPageProps) {
  const { id } = await params;
  const summary = boardSummaries[id] ?? boardSummaries.free;

  return (
    <section style={{ display: 'grid', gap: '16px' }}>
      <header style={{ display: 'grid', gap: '8px' }}>
        <p style={{ margin: 0, fontSize: '13px', color: '#475467' }}>모바일 공개 게시판</p>
        <h1 style={{ margin: 0, fontSize: '24px' }}>{`게시판 ${id}`}</h1>
        <p style={{ margin: 0, color: '#667085', lineHeight: 1.6 }}>
          검증이 끝난 공개 글만 빠르게 읽을 수 있는 모바일 보드 요약입니다.
        </p>
      </header>

      <article
        style={{
          display: 'grid',
          gap: '10px',
          padding: '18px 16px',
          borderRadius: '18px',
          background: '#ffffff',
          boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
        }}
      >
        <strong style={{ fontSize: '18px' }}>{summary.title}</strong>
        <p style={{ margin: 0, color: '#475467', lineHeight: 1.6 }}>{summary.excerpt}</p>
        <Link href={`/post/${id}-hot`} style={{ color: '#1d4ed8', fontWeight: 700 }}>
          자세히 보기
        </Link>
      </article>
    </section>
  );
}
