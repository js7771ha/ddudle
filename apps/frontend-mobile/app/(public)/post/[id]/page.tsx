import Link from 'next/link';
import { buildMobilePostSeo } from '../../../../lib/seo/build-post-seo';

type PostPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function generateMetadata({ params }: PostPageProps) {
  const { id } = await params;

  return buildMobilePostSeo(id, '게시글');
}

export default async function PostPage({ params }: PostPageProps) {
  const { id } = await params;
  const boardId = id.split('-')[0] || 'free';

  return (
    <article style={{ display: 'grid', gap: '16px' }}>
      <header style={{ display: 'grid', gap: '10px' }}>
        <Link href={`/board/${boardId}`} style={{ color: '#1d4ed8', fontWeight: 700 }}>
          {`/board/${boardId}`}
        </Link>
        <h1 style={{ margin: 0, fontSize: '26px', lineHeight: 1.2 }}>{`게시글 ${id}`}</h1>
        <p style={{ margin: 0, color: '#667085', lineHeight: 1.6 }}>
          모바일 본문 미리보기
        </p>
      </header>

      <section
        style={{
          padding: '18px 16px',
          borderRadius: '18px',
          background: '#ffffff',
          boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
          lineHeight: 1.7,
        }}
      >
        <p style={{ margin: 0 }}>
          짧은 본문과 핵심 댓글만 우선 보여 주고, 세부 상호작용은 다음 단계에서 확장할 예정입니다.
        </p>
      </section>
    </article>
  );
}
