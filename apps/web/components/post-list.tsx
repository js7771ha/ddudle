import Link from 'next/link';
import type { PublicBoardPostSummary } from '../lib/api';

type PostListProps = {
  posts: PublicBoardPostSummary[];
};

export function PostList({ posts }: PostListProps) {
  if (posts.length === 0) {
    return <p>아직 등록된 글이 없습니다.</p>;
  }

  return (
    <section aria-labelledby="board-posts-heading">
      <h2 id="board-posts-heading">최신 글</h2>
      <ul>
        {posts.map((post) => (
          <li key={post.id}>
            <Link href={`/posts/${post.id}`}>{post.title}</Link>
            <div>{post.authorName}</div>
            <time dateTime={post.createdAt}>{post.createdAt}</time>
            <div>댓글 {post.commentCount}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}
