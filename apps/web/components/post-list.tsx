import Link from 'next/link';
import { AdSlot } from './ad-slot';
import type { PublicBoardPostSummary } from '../lib/api';

type PostListProps = {
  posts: PublicBoardPostSummary[];
};

export function PostList({ posts }: PostListProps) {
  if (posts.length === 0) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--muted-foreground)' }}>등록된 게시글이 없습니다.</div>;
  }

  return (
    <div className="post-list-container">
      {posts.map((post, index) => (
        <div key={post.id}>
          {/* 인피드 광고: 8번째 게시물마다 노출 */}
          {index > 0 && index % 8 === 0 && (
            <div className="in-feed-ad">
              <div className="ad-label">SPONSORED</div>
              <AdSlot enabled={true} slotId={`infeed-${index}`} />
            </div>
          )}
          
          <div className="post-row">
            <div className="post-main">
              <Link href={`/posts/${post.id}`} className="post-title">
                {post.title}
                {post.commentCount > 0 && (
                  <span style={{ color: '#ef4444', fontSize: '12px', marginLeft: '6px', fontWeight: 'bold' }}>
                    [{post.commentCount}]
                  </span>
                )}
              </Link>
              <div className="post-meta-inline">
                <span style={{ color: 'var(--foreground)', fontWeight: 500 }}>{post.authorName}</span>
                <span>•</span>
                <span>{formatDate(post.createdAt)}</span>
              </div>
            </div>
            <div className="post-stats">
              <span className="stat-item">조회 1.2k</span>
              <span className="stat-item highlight">추천 42</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  if (diff < 86400000 && date.getDate() === now.getDate()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: '2-digit', day: '2-digit' });
}
