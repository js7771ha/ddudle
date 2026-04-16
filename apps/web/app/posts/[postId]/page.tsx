import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CommentThread } from '../../../components/comment-thread';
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
        </article>
        <CommentThread comments={data.comments} />
      </main>
    );
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      notFound();
    }

    throw error;
  }
}
