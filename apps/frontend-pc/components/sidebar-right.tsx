import Link from 'next/link';
import React from 'react';
import { AdBanner } from './ad-banner';

type SidebarRightProps = {
  user: unknown;
};

export function SidebarRight({ user }: SidebarRightProps) {
  void user;

  return (
    <aside className="sidebar-right sticky-aside">
      <AdBanner type="sidebar" slot="sidebarPrimary" />

      <div className="widget-box">
        <div className="widget-title">
          <span>🔥 실시간 베스트</span>
          <Link href="#" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-muted)' }}>더보기</Link>
        </div>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {[
            '오늘 점심 메뉴 추천받는다',
            '현시각 난리난 홍대 상황.jpg',
            '신입사원이 보낸 카톡인데 이거 맞냐?',
            '이번 주 로또 당첨 번호 분석',
            '우리 동네 길고양이 근황'
          ].map((title, i) => (
            <li key={i}>
              <Link href="#" style={{ 
                display: 'flex', 
                gap: '12px', 
                fontSize: '13px', 
                alignItems: 'center',
                padding: '8px 4px',
                borderRadius: '6px',
                transition: 'background-color 0.2s'
              }} className="hover:bg-gray-50">
                <span style={{ 
                  fontWeight: 900, 
                  color: i < 3 ? 'var(--popular)' : 'var(--text-muted)', 
                  width: '18px',
                  textAlign: 'center',
                  fontSize: '14px'
                }}>
                  {i + 1}
                </span>
                <span style={{ 
                  overflow: 'hidden', 
                  textOverflow: 'ellipsis', 
                  whiteSpace: 'nowrap',
                  flex: 1,
                  fontWeight: 500
                }}>
                  {title}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <AdBanner type="sidebar" slot="sidebarSticky" className="sticky-ad" />
    </aside>
  );
}
