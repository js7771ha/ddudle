import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdSlot } from '../../../components/ad-slot';
import { PostList } from '../../../components/post-list';
import { ApiRequestError, getPublicBoardPage } from '../../../lib/api';

export const dynamic = 'force-dynamic';

type BoardPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function BoardPage({ params }: BoardPageProps) {
  const { slug } = await params;

  try {
    const data = await getPublicBoardPage(slug);

    return (
      <div>
        <header style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <Link href="/" style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600 }}>전체 게시판</Link>
            <span style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>&gt;</span>
            <span style={{ fontSize: '12px', fontWeight: 600 }}>{data.board.name}</span>
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, margin: '0 0 8px 0' }}>{data.board.name}</h1>
          <div style={{ display: 'flex', gap: '12px', fontSize: '13px', color: 'var(--muted-foreground)' }}>
            <span>{identityModeLabel[data.board.identityMode]}</span>
            <span>|</span>
            <span>{writeRuleLabel[data.board.writeRule]}</span>
          </div>
        </header>

        <div style={{ marginBottom: '16px' }}>
          <AdSlot enabled={data.adPolicy.showTopAd} slotId={`board-top-${data.board.slug}`} />
        </div>

        <PostList posts={data.posts} />

        <div style={{ marginTop: '16px' }}>
          <AdSlot enabled={data.adPolicy.showBottomAd} slotId={`board-bottom-${data.board.slug}`} />
        </div>

        <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
          <Link 
            href={`/write/${data.board.slug}`}
            style={{ 
              backgroundColor: 'var(--primary)', 
              color: 'white', 
              padding: '8px 24px', 
              borderRadius: '6px', 
              fontWeight: 700,
              fontSize: '14px'
            }}
          >
            글쓰기
          </Link>
        </div>
      </div>
    );
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      notFound();
    }

    throw error;
  }
}

const identityModeLabel = {
  NICKNAME: '닉네임 공개',
  PUBLIC_ANONYMOUS: '익명 공개',
  REAL_NAME: '실명 공개',
} as const;

const writeRuleLabel = {
  VERIFIED_MEMBER: '검증 회원 작성',
} as const;
