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
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

type BoardPageContentOptions = {
  boardPath: string[];
  homeHref?: string;
  buildPostHref?: (post: PublicBoardPostSummary, pathSlug: string) => string;
  buildBoardPageHref?: (pathSlug: string, page: number) => string;
  page?: number;
};

export default async function BoardPage({ params, searchParams }: CanonicalBoardPageProps) {
  const { boardPath } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;

  return renderBoardPage({
    boardPath,
    page: readPageParam(resolvedSearchParams?.page),
  });
}

export async function renderBoardPage({
  boardPath,
  homeHref = '/',
  buildPostHref = defaultPostHref,
  buildBoardPageHref = defaultBoardPageHref,
  page = 1,
}: BoardPageContentOptions) {
  const pathSlug = boardPath.join('/');

  try {
    const data = await getPublicBoardPage(pathSlug, page);

    return (
      <div>
        {data.adPolicy.boardTopAd ? <AdBanner type="top" slot={`board-top-${data.board.slug}`} /> : null}

        <header
          style={{
            marginBottom: '24px',
            borderBottom: '2px solid var(--dc-blue)',
            paddingBottom: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '16px',
          }}
        >
          <h1 style={{ fontSize: '26px', fontWeight: 900, margin: 0, letterSpacing: '-1px' }}>{data.board.name}</h1>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-sub)' }}>게시판 이용안내</span>
        </header>

        {data.board.hasChildren ? (
          <ChildBoardList boards={data.children} />
        ) : (
          <>
            <div
              style={{
                marginBottom: '14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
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

            <PostList
              posts={data.posts}
              buildPostHref={(post) => buildPostHref(post, data.board.pathSlug)}
              middleAdSlot={data.adPolicy.boardListMiddleAd ? `board-list-middle-${data.board.slug}` : undefined}
            />

            <div
              style={{
                marginTop: '24px',
                borderTop: '1px solid var(--border-color)',
                paddingTop: '20px',
              }}
            >
              <PaginationNav
                currentPage={data.pagination.page}
                totalPages={data.pagination.totalPages}
                buildHref={(nextPage) => buildBoardPageHref(data.board.pathSlug, nextPage)}
              />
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
    <section className="sidebar-widget dc-list-shell" data-dc-list="child-boards">
      <h2 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: 800 }}>하위 게시판</h2>
      <ul className="post-list dc-list-rows">
        {boards.map((board) => (
          <li key={board.pathSlug} className="post-item dc-list-row">
            <Link href={`/${board.pathSlug}`} className="dc-list-link" style={{ fontSize: '15px', fontWeight: 700 }}>
              {board.name}
            </Link>
            <div className="dc-list-meta" style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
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

function defaultBoardPageHref(pathSlug: string, page: number) {
  return page > 1 ? `/${pathSlug}?page=${page}` : `/${pathSlug}`;
}

function PaginationNav({
  currentPage,
  totalPages,
  buildHref,
}: {
  currentPage: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  const safeTotalPages = Math.max(totalPages, 1);
  const startPage = Math.floor((Math.max(currentPage, 1) - 1) / 10) * 10 + 1;
  const endPage = Math.min(startPage + 9, safeTotalPages);
  const pages = Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index);
  const showEdgeControls = safeTotalPages > 10;

  return (
    <nav aria-label="게시글 페이지네이션" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
      {showEdgeControls ? (
        <>
          <Link href={buildHref(1)} style={paginationLinkStyle}>
            {'<<'}
          </Link>
          <Link href={buildHref(Math.max(1, currentPage - 1))} style={paginationLinkStyle}>
            {'<'}
          </Link>
        </>
      ) : null}
      {pages.map((pageNumber) => (
        <Link
          key={pageNumber}
          href={buildHref(pageNumber)}
          style={{
            ...paginationLinkStyle,
            ...(pageNumber === currentPage ? activePaginationLinkStyle : null),
          }}
        >
          {pageNumber}
        </Link>
      ))}
      {showEdgeControls ? (
        <>
          <Link href={buildHref(Math.min(safeTotalPages, currentPage + 1))} style={paginationLinkStyle}>
            {'>'}
          </Link>
          <Link href={buildHref(safeTotalPages)} style={paginationLinkStyle}>
            {'>>'}
          </Link>
        </>
      ) : null}
    </nav>
  );
}

const paginationLinkStyle = {
  minWidth: '28px',
  height: '28px',
  padding: '0 8px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: '1px solid var(--border-color)',
  background: 'var(--bg-main)',
  fontSize: '12px',
  fontWeight: 700,
  color: 'var(--text-primary)',
  textDecoration: 'none',
} as const;

const activePaginationLinkStyle = {
  borderColor: 'var(--primary)',
  color: 'var(--primary)',
} as const;

function readPageParam(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number(raw ?? '1');
  return Number.isInteger(page) && page > 0 ? page : 1;
}
