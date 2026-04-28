import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdBanner } from '../../../components/ad-banner';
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

  return renderBoardPage({ slug });
}

type BoardPageContentOptions = {
  slug: string;
  homeHref?: string;
  buildPostHref?: (post: Awaited<ReturnType<typeof getPublicBoardPage>>['posts'][number]) => string;
};

export async function renderBoardPage({
  slug,
  homeHref = '/',
  buildPostHref,
}: BoardPageContentOptions) {
  try {
    const data = await getPublicBoardPage(slug);

    return (
      <div>
        {data.adPolicy.boardTopAd ? (
          <AdBanner type="top" slot={`board-top-${data.board.slug}`} />
        ) : null}

        <header style={{ marginBottom: '24px', borderBottom: '2px solid var(--dc-blue)', paddingBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Link href={homeHref} style={{ fontSize: '12px', color: 'var(--dc-blue)', fontWeight: 800 }}>전체 게시판</Link>
            <span style={{ fontSize: '11px', color: 'var(--text-sub)' }}>&gt;</span>
            <span style={{ fontSize: '12px', fontWeight: 800 }}>{data.board.name}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <h1 style={{ fontSize: '26px', fontWeight: 900, margin: 0, letterSpacing: '-1px' }}>{data.board.name}</h1>
            <div style={{ display: 'flex', gap: '12px', fontSize: '12px', color: 'var(--text-sub)' }}>
              <span>{identityModeLabel[data.board.identityMode]}</span>
              <span>|</span>
              <span>{writeRuleLabel[data.board.writeRule]}</span>
            </div>
          </div>
        </header>

        <PostList
          posts={data.posts}
          buildPostHref={buildPostHref}
          middleAdSlot={data.adPolicy.boardListMiddleAd ? `board-list-middle-${data.board.slug}` : undefined}
        />

        <div style={{ 
          marginTop: '24px', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          borderTop: '1px solid var(--border-color)',
          paddingTop: '20px'
        }}>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button className="btn-secondary" style={{ padding: '6px 12px', background: 'var(--bg-main)', border: '1px solid var(--border-color)', fontSize: '12px' }}>전체글</button>
            <button className="btn-secondary" style={{ padding: '6px 12px', background: 'var(--bg-main)', border: '1px solid var(--border-color)', fontSize: '12px' }}>개념글</button>
          </div>
          
          <Link 
            href={`/write/${data.board.slug}`}
            className="btn-primary"
            style={{ 
              padding: '10px 30px', 
              fontSize: '15px'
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
