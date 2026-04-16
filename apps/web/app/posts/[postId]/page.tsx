import { AttachmentGallery } from '../../../components/attachment-gallery';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CommentForm } from '../../../components/comment/comment-form';
import { CommentThread } from '../../../components/comment-thread';
import { AuthGateMessage } from '../../../components/forms/auth-gate-message';
import { ReportForm } from '../../../components/forms/report-form';
import { ApiRequestError, getPublicPostPage } from '../../../lib/api';
import { getSessionUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

type PostPageProps = {
  params: Promise<{
    postId: string;
  }>;
};

export default async function PostPage({ params }: PostPageProps) {
  const { postId } = await params;

  try {
    const [data, user] = await Promise.all([getPublicPostPage(postId), getSessionUser()]);

    return (
      <main>
        <p>
          <Link href={`/boards/${data.post.board.slug}`}>{data.post.board.name}</Link>
        </p>
        <article>
          <header>
            <h1>{data.post.title}</h1>
            <p>{data.post.authorName}</p>
            <time dateTime={data.post.createdAt}>{data.post.createdAt}</time>
          </header>
          <pre>{data.post.contentMarkdown}</pre>
          <AttachmentGallery objectKeys={data.post.imageObjectKeys} />
          {user?.status === 'active' ? <ReportForm targetId={postId} targetType="POST" /> : null}
        </article>
        <CommentThread canReport={user?.status === 'active'} comments={data.comments} />
        <section aria-labelledby="comment-form-heading">
          <h2 id="comment-form-heading">댓글 작성</h2>
          {!user ? (
            <>
              <p>로그인 후 댓글을 작성할 수 있습니다.</p>
              <p>
                <Link href="/login">로그인으로 이동</Link>
              </p>
            </>
          ) : user.status !== 'active' ? (
            <AuthGateMessage status={user.status} />
          ) : (
            <CommentForm canWrite postId={postId} />
          )}
        </section>
      </main>
    );
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      notFound();
    }

    throw error;
  }
}
