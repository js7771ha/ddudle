import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdBanner } from '../../components/ad-banner';
import { PostList } from '../../components/post-list';
import {
  ApiRequestError,
  getPublicBoardPage,
  type PublicBoardNodeSummary,
  type PublicBoardPostSummary,
} from '../../lib/api';

export const dynamic = 'force-dynamic';

type CanonicalBoardPageProps = {
  params: Promise<{
    boardPath: string[];
  }>;
};

type BoardPageContentOptions = {
  boardPath: string[];
  homeHref?: string;
  buildPostHref?: (post: PublicBoardPostSummary, pathSlug: string) => string;
};

export default async function BoardPage({ params }: CanonicalBoardPageProps) {
  const { boardPath } = await params;

  return renderBoardPage({ boardPath });
}

export async function renderBoardPage({
  boardPath,
  homeHref = '/',
  buildPostHref = defaultPostHref,
}: BoardPageContentOptions) {
  const pathSlug = boardPath.join('/');

  try {
    const data = await getPublicBoardPage(pathSlug);

    return (
      <div>
        {data.adPolicy.boardTopAd ? <AdBanner type="top" slot={`board-top-${data.board.slug}`} /> : null}

        <header style={{ marginBottom: '24px', borderBottom: '2px solid var(--dc-blue)', paddingBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
            <Link href={homeHref} style={{ fontSize: '12px', color: 'var(--dc-blue)', fontWeight: 800 }}>
              전체 게시판
            </Link>
            <span style={{ fontSize: '11px', color: 'var(--text-sub)' }}>&gt;</span>
            <span style={{ fontSize: '12px', fontWeight: 800 }}>{data.board.pathSlug}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px' }}>
            <div style={{ display: 'grid', gap: '8px' }}>
              <h1 style={{ fontSize: '26px', fontWeight: 900, margin: 0, letterSpacing: '-1px' }}>{data.board.name}</h1>
              <div style={{ fontSize: '12px', color: 'var(--text-sub)' }}>
                {data.board.depth}depth · {data.board.hasChildren ? '하위 게시판 있음' : '리프 게시판'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', fontSize: '12px', color: 'var(--text-sub)', flexWrap: 'wrap' }}>
              <span>{identityModeLabel[data.board.identityMode]}</span>
              <span>|</span>
              <span>{writeRuleLabel[data.board.writeRule]}</span>
            </div>
          </div>
        </header>

        {data.board.hasChildren ? (
          <ChildBoardList boards={data.children} />
        ) : (
          <>
            <PostList
              posts={data.posts}
              buildPostHref={(post) => buildPostHref(post, data.board.pathSlug)}
              middleAdSlot={data.adPolicy.boardListMiddleAd ? `board-list-middle-${data.board.slug}` : undefined}
            />

            <div
              style={{
                marginTop: '24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: '1px solid var(--border-color)',
                paddingTop: '20px',
              }}
            >
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  className="btn-secondary"
                  style={{
                    padding: '6px 12px',
                    background: 'var(--bg-main)',
                    border: '1px solid var(--border-color)',
                    fontSize: '12px',
                  }}
                >
                  전체글
                </button>
                <button
                  className="btn-secondary"
                  style={{
                    padding: '6px 12px',
                    background: 'var(--bg-main)',
                    border: '1px solid var(--border-color)',
                    fontSize: '12px',
                  }}
                >
                  개념글
                </button>
              </div>

              <Link
                href={`/write/${encodeURIComponent(data.board.pathSlug)}`}
                className="btn-primary"
                style={{
                  padding: '10px 30px',
                  fontSize: '15px',
                }}
              >
                글쓰기
              </Link>
            </div>
          </>
        )}
      </div>
    );
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      notFound();
    }

    throw error;
  }
}

function ChildBoardList({ boards }: { boards: PublicBoardNodeSummary[] }) {
  if (boards.length === 0) {
    return <p>하위 게시판이 아직 없습니다.</p>;
  }

  return (
    <section className="sidebar-widget">
      <h2 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: 800 }}>하위 게시판</h2>
      <ul className="post-list">
        {boards.map((board) => (
          <li key={board.pathSlug} className="post-item">
            <Link href={`/${board.pathSlug}`} style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>
              {board.name}
            </Link>
            <div style={{ color: 'var(--muted-foreground)', fontSize: '0.875rem' }}>
              {board.depth}depth · {board.pathSlug} · {board.hasChildren ? '하위 게시판' : '게시글 목록'}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function defaultPostHref(post: PublicBoardPostSummary, pathSlug: string) {
  return `/${pathSlug}/posts/${post.id}`;
}

const identityModeLabel = {
  NICKNAME: '닉네임 공개',
  PUBLIC_ANONYMOUS: '익명 공개',
  REAL_NAME: '실명 공개',
} as const;

const writeRuleLabel = {
  VERIFIED_MEMBER: '검증 회원 작성',
} as const;
