import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AttachmentGallery } from '../components/attachment-gallery';
import { CommentForm } from '../components/comment/comment-form';
import { CommentThread } from '../components/comment-thread';
import { AuthGateMessage } from '../components/forms/auth-gate-message';
import { AdBanner } from '../components/ad-banner';
import { ApiRequestError, getPublicPostPage, type PublicPostPageResponse } from '../lib/api';
import { getSessionUser } from '../lib/auth';
import { buildPcPostSeo } from '../lib/seo/build-post-seo';

type PostPageContentOptions = {
  postId: string;
  buildBoardHref?: (board: PublicPostPageResponse['post']['board']) => string;
};

export async function generatePathPostMetadata(postId: string) {
  return buildPcPostSeo(postId, '게시글');
}

export async function renderPathPostPage({
  postId,
  buildBoardHref = defaultBoardHref,
}: PostPageContentOptions) {
  try {
    const [data, user] = await Promise.all([getPublicPostPage(postId), getSessionUser()]);

    return (
      <div
        style={{
          background: 'var(--bg-main)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}
      >
        <article style={{ padding: '32px' }}>
          {data.adPolicy.boardTopAd ? <AdBanner type="top" slot={`board-top-${data.post.board.slug}`} /> : null}

          <header style={{ borderBottom: '1px solid var(--border)', paddingBottom: '20px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
              <Link href="/" style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 700 }}>
                전체 게시판
              </Link>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>&gt;</span>
              <Link
                href={buildBoardHref(data.post.board)}
                style={{
                  fontSize: '13px',
                  color: 'var(--primary)',
                  fontWeight: 700,
                  backgroundColor: 'var(--primary-bg)',
                  padding: '4px 10px',
                  borderRadius: '6px',
                }}
              >
                {data.post.board.name}
              </Link>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{data.post.board.pathSlug}</span>
            </div>
            <h1
              style={{
                fontSize: '22px',
                fontWeight: 800,
                margin: '0 0 16px 0',
                lineHeight: 1.4,
                color: 'var(--text-primary)',
                letterSpacing: '-0.5px',
              }}
            >
              {data.post.title}
            </h1>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '12.3px',
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--bg-sub)',
                padding: '10px 16px',
                borderRadius: '8px',
              }}
            >
              <div>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700, marginRight: '12px' }}>
                  {data.post.authorName}
                </span>
                <span>{new Date(data.post.createdAt).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', gap: '16px', fontWeight: 500 }}>
                <span>조회 2,451</span>
                <span style={{ color: 'var(--popular)' }}>추천 84</span>
                <span style={{ color: 'var(--activity)' }}>댓글 {data.comments.length}</span>
              </div>
            </div>
          </header>

          {data.adPolicy.postTopAd ? <AdBanner type="content" slot="postTop" /> : null}

          <div style={{ fontSize: '13px', lineHeight: 1.8, color: 'var(--text-primary)', minHeight: '400px', padding: '10px 0' }}>
            <AttachmentGallery objectKeys={data.post.imageObjectKeys} />
            <div style={{ whiteSpace: 'pre-wrap', marginBottom: '40px' }}>{data.post.contentMarkdown}</div>
          </div>

          {data.adPolicy.postBottomAd ? <AdBanner type="content" slot="postBottom" /> : null}

          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', margin: '60px 0' }}>
            <button
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '16px 40px',
                border: '2px solid var(--popular)',
                color: 'var(--popular)',
                fontWeight: 800,
                background: 'var(--popular-bg)',
                borderRadius: '12px',
                cursor: 'pointer',
                fontSize: '13px',
                transition: 'all 0.2s',
              }}
            >
              <span style={{ fontSize: '20px', marginBottom: '4px' }}>👍</span>
              <span>84</span>
            </button>
            <button
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '16px 40px',
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
                fontWeight: 700,
                background: 'var(--bg-sub)',
                borderRadius: '12px',
                cursor: 'pointer',
                fontSize: '13px',
                transition: 'all 0.2s',
              }}
            >
              <span style={{ fontSize: '20px', marginBottom: '4px' }}>🚨</span>
              <span style={{ fontSize: '13px' }}>신고</span>
            </button>
          </div>
        </article>

        <section style={{ background: 'var(--bg-sub)', padding: '32px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
            <span style={{ fontSize: '20px' }}>💬</span>
            <h3 style={{ fontSize: '13px', fontWeight: 800, margin: 0 }}>
              전체 댓글 <span style={{ color: 'var(--activity)' }}>{data.comments.length}</span>
            </h3>
          </div>
          <div style={{ marginBottom: '24px' }}>
            {!user ? <p>로그인하고 이메일 인증을 완료해야 댓글을 작성할 수 있습니다.</p> : null}
            {user && user.status !== 'active' ? <AuthGateMessage status={user.status} /> : null}
            {user?.status === 'active' ? <CommentForm canWrite postId={postId} /> : null}
          </div>
          <CommentThread canReport={false} comments={data.comments} />
        </section>
      </div>
    );
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      notFound();
    }

    throw error;
  }
}

function defaultBoardHref(board: PublicPostPageResponse['post']['board']) {
  return `/${board.pathSlug}`;
}
