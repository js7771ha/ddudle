import React from 'react';
import Link from 'next/link';
import { AdBanner } from './ad-banner';
import type { PublicBoardPostSummary } from '../lib/api';

interface PostListProps {
  posts: PublicBoardPostSummary[];
  buildPostHref?: (post: PublicBoardPostSummary) => string;
  middleAdSlot?: string;
}

export function PostList({ posts, buildPostHref = defaultPostHref, middleAdSlot }: PostListProps) {
  // 광고 삽입 간격 (게시글 7개마다)
  const AD_INTERVAL = 7;

  return (
    <div className="post-list-container">
      <table className="post-table">
        <colgroup>
          <col width="50" />
          <col width="*" />
          <col width="100" />
          <col width="50" />
          <col width="50" />
          <col width="50" />
        </colgroup>
        <thead>
          <tr>
            <th>번호</th>
            <th>제목</th>
            <th>글쓴이</th>
            <th>날짜</th>
            <th>조회</th>
            <th>추천</th>
          </tr>
        </thead>
        <tbody>
          {/* 상단 공지 고정 예시 */}
          <tr className="notice">
            <td>공지</td>
            <td className="title">
              <Link href="#">[안내] 커뮤니티 통합 공지 및 이용 수칙 (업데이트: 04.24)</Link>
            </td>
            <td style={{ fontWeight: 700 }}>운영자</td>
            <td>04.24</td>
            <td>1.5k</td>
            <td>240</td>
          </tr>

          {posts.map((post, index) => (
            <React.Fragment key={post.id}>
              {/* 리스트 중간 광고 삽입 */}
              {middleAdSlot && index > 0 && index % AD_INTERVAL === 0 && (
                <tr className="sponsored-row" style={{ backgroundColor: 'var(--bg-sub)' }}>
                  <td colSpan={6} style={{ padding: '8px 16px' }}>
                    <AdBanner type="inline" slot={middleAdSlot} />
                  </td>
                </tr>
              )}
              
              <tr style={{ cursor: 'pointer' }}>
                <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                  {formatPostNumber(post.id)}
                </td>
                <td className="title">
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <Link href={buildPostHref(post)} style={{
                      color: 'var(--text-primary)', 
                      fontWeight: 600,
                      fontSize: '13px'
                    }}>
                      {post.title}
                    </Link>
                    {post.commentCount > 0 && (
                      <span style={{ 
                        color: 'var(--activity)', 
                        backgroundColor: 'var(--activity-bg)',
                        fontSize: '11px', 
                        padding: '1px 6px',
                        borderRadius: '10px',
                        marginLeft: '8px', 
                        fontWeight: 800 
                      }}>
                        {post.commentCount}
                      </span>
                    )}
                  </div>
                </td>
                <td style={{ fontSize: '12.3px', color: 'var(--text-secondary)' }}>
                  <span title={post.authorName}>{post.authorName}</span>
                </td>
                <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {formatDate(post.createdAt)}
                </td>
                <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {Math.floor(Math.random() * 500) + 10}
                </td>
                <td style={{ 
                  fontSize: '12.3px', 
                  color: 'var(--popular)', 
                  fontWeight: 800 
                }}>
                  {Math.floor(Math.random() * 30)}
                </td>
              </tr>
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  
  if (date.toDateString() === now.toDateString()) {
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }
  
  return `${(date.getMonth() + 1).toString().padStart(2, '0')}.${date.getDate().toString().padStart(2, '0')}`;
}

function defaultPostHref(post: PublicBoardPostSummary) {
  return `/posts/${post.id}`;
}

function formatPostNumber(postId: number) {
  return String(postId).padStart(4, '0').slice(-4);
}
