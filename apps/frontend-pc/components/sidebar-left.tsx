import Link from 'next/link';
import React from 'react';
import { AdBanner } from './ad-banner';

interface SidebarLeftProps {
  boards: { slug: string; name: string }[];
}

export function SidebarLeft({ boards }: SidebarLeftProps) {
  return (
    <aside className="sidebar-left sticky-aside">
      <div className="widget-box" style={{ padding: '12px' }}>
        <div className="widget-title" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '8px', marginBottom: '8px' }}>
          <span>📌 전체 게시판</span>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <Link href="/" style={{ 
            fontWeight: 800, 
            color: 'var(--primary)', 
            padding: '8px 10px',
            borderRadius: '6px',
            backgroundColor: 'var(--primary-bg)',
            marginBottom: '6px',
            fontSize: '13px'
          }}>
            🏠 홈 바로가기
          </Link>
          {boards.map(board => (
            <Link 
              key={board.slug} 
              href={`/boards/${board.slug}`}
              style={{ 
                padding: '6px 10px', 
                fontSize: '13px',
                borderRadius: '6px',
                transition: 'background-color 0.2s'
              }}
              className="hover:bg-gray-100"
            >
              {board.name}
            </Link>
          ))}
        </nav>
      </div>
      
      <div className="widget-box" style={{ padding: '12px' }}>
        <div className="widget-title">🔗 주요 서비스</div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '13px' }}>
          <Link href="/search" style={{ padding: '6px 10px', borderRadius: '6px' }} className="hover:bg-gray-100">🔍 통합 검색</Link>
          <Link href="/mypage" style={{ padding: '6px 10px', borderRadius: '6px' }} className="hover:bg-gray-100">👤 마이페이지</Link>
        </nav>
      </div>

      <AdBanner type="sidebar" id="left-wing-banner" />
    </aside>
  );
}
