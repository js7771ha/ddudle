import Link from 'next/link';
import React from 'react';
import { AdBanner } from './ad-banner';

export function SidebarRight() {
  return (
    <aside className="sidebar-right sticky-aside">
      <div className="widget-box" style={{ padding: '20px' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
            커뮤니티를 더 즐겁게, <span style={{ color: 'var(--primary)', fontWeight: 800 }}>떠들!</span>
          </p>
          <Link
            href="/login"
            className="btn-primary"
            style={{ width: '100%', maxWidth: '100%', display: 'block', boxSizing: 'border-box' }}
          >
            로그인
          </Link>
          <div style={{ 
            marginTop: '16px', 
            display: 'flex', 
            justifyContent: 'center', 
            gap: '16px', 
            fontSize: '12px',
            color: 'var(--text-muted)',
            fontWeight: 500
          }}>
            <Link href="/register" className="hover:text-primary">회원가입</Link>
            <span style={{ color: 'var(--border)' }}>|</span>
            <Link href="#" className="hover:text-primary">ID/PW 찾기</Link>
          </div>
        </div>
      </div>

      <AdBanner type="sidebar" id="right-rect-1" />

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

      <AdBanner type="sidebar" id="right-skyscraper-sticky" className="sticky-ad" />
    </aside>
  );
}
