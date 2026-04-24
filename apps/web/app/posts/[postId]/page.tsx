import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AttachmentGallery } from '../../../components/attachment-gallery';
import { CommentThread } from '../../../components/comment-thread';
import { AdSlot } from '../../../components/ad-slot';
import { ApiRequestError, getPublicPostPage } from '../../../lib/api';

export const dynamic = 'force-dynamic';

type PostPageProps = {
  params: Promise<{
    postId: string;
  }>;
};

export default async function PostPage({ params }: PostPageProps) {
  const { postId } = await params;

  try {
    const data = await getPublicPostPage(postId);

    return (
      <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
        <article style={{ padding: '24px' }}>
          <header style={{ borderBottom: '1px solid var(--border)', paddingBottom: '20px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Link href={`/boards/${data.post.board.slug}`} style={{ fontSize: '14px', color: 'var(--primary)', fontWeight: 600 }}>
                {data.post.board.name}
              </Link>
            </div>
            <h1 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 16px 0', lineHeight: 1.4 }}>{data.post.title}</h1>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: 'var(--muted-foreground)' }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <span style={{ color: 'var(--foreground)', fontWeight: 600 }}>{data.post.authorName}</span>
                <span>{new Date(data.post.createdAt).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <span>조회 2,451</span>
                <span>추천 84</span>
                <span>댓글 {data.comments.length}</span>
              </div>
            </div>
          </header>

          <AdSlot enabled={true} slotId="post-body-top" />

          <div style={{ fontSize: '16px', lineHeight: 1.8, color: 'var(--foreground)', minHeight: '200px', marginBottom: '32px' }}>
            <AttachmentGallery objectKeys={data.post.imageObjectKeys} />
            <div style={{ whiteSpace: 'pre-wrap' }}>{data.post.contentMarkdown}</div>
          </div>

          <AdSlot enabled={true} slotId="post-body-bottom" />

          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', margin: '40px 0' }}>
            <button style={{ padding: '10px 24px', borderRadius: '8px', border: '2px solid var(--primary)', color: 'var(--primary)', fontWeight: 700, background: 'none' }}>👍 추천</button>
            <button style={{ padding: '10px 24px', borderRadius: '8px', border: '1px solid var(--border)', color: 'var(--muted-foreground)', fontWeight: 700, background: 'none' }}>🚨 신고</button>
          </div>
        </article>

        <section style={{ background: 'var(--muted)', padding: '24px', borderTop: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px' }}>전체 댓글 {data.comments.length}개</h3>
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
