import Image from 'next/image';
import Link from 'next/link';
import { SwitchToMobileButton } from './layout/switch-to-mobile-button';

const pageFrameMaxWidth = '1648px';
const pageHorizontalPadding = '24px';
const navFrameStyle = {
  width: '100%',
  maxWidth: pageFrameMaxWidth,
  margin: '0 auto',
  padding: `0 ${pageHorizontalPadding}`,
  boxSizing: 'border-box',
} satisfies React.CSSProperties;

type SiteHeaderProps = {
  boards: { slug: string; name: string }[];
  canAccessAdmin: boolean;
};

export function SiteHeader({ boards, canAccessAdmin }: SiteHeaderProps) {
  return (
    <header className="site-header" style={{ 
      backgroundColor: 'var(--bg-main)', 
      borderBottom: '1px solid var(--border)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
    }}>
      <div className="header-inner" style={{ 
        width: '100%',
        maxWidth: pageFrameMaxWidth, 
        margin: '0 auto', 
        padding: `0 ${pageHorizontalPadding}`,
        boxSizing: 'border-box',
        height: '72px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between' 
      }}>
        <div className="logo" style={{ flexShrink: 0 }}>
          <Link href="/" aria-label="떠들 beta 홈" style={{ display: 'flex', alignItems: 'center' }}>
            <Image
              src="/logo.png"
              alt="떠들 beta"
              width={1102}
              height={226}
              priority
              style={{ width: '150px', height: 'auto', display: 'block' }}
            />
            <span
              style={{
                position: 'absolute',
                width: '1px',
                height: '1px',
                padding: 0,
                margin: '-1px',
                overflow: 'hidden',
                clip: 'rect(0, 0, 0, 0)',
                whiteSpace: 'nowrap',
                border: 0,
              }}
            >
              떠들 beta
            </span>
          </Link>
        </div>
        
        <div className="header-center" style={{ flex: 1, maxWidth: '600px', margin: '0 40px' }}>
          <form action="/search" style={{ position: 'relative', display: 'flex' }}>
            <input 
              name="q" 
              placeholder="관심 있는 주제를 검색해보세요" 
              style={{ 
                width: '100%', 
                padding: '12px 48px 12px 16px', 
                border: '2px solid var(--primary)', 
                borderRadius: '8px', 
                outline: 'none',
                fontSize: '15px',
                fontWeight: 500,
                backgroundColor: 'var(--bg-sub)'
              }} 
            />
            <button type="submit" style={{ 
              position: 'absolute', 
              right: '4px', 
              top: '4px', 
              bottom: '4px', 
              width: '40px', 
              border: 'none', 
              background: 'var(--primary)', 
              color: 'white',
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              🔍
            </button>
          </form>
        </div>

        <nav className="header-right" style={{ display: 'flex', gap: '24px', fontWeight: 700, fontSize: '15px' }}>
          <Link href="/" className="hover:text-primary">홈</Link>
          <Link href="#" className="hover:text-primary" style={{ color: 'var(--popular)' }}>🔥 인기게시판</Link>
          {canAccessAdmin && <Link href="/admin" style={{ color: 'var(--danger)' }}>Admin</Link>}
        </nav>
      </div>

      <div
        style={{
          position: 'relative',
          left: '50%',
          width: '100vw',
          minWidth: '320px',
          marginLeft: '-50vw',
          borderTop: '1px solid rgba(255,255,255,0.18)',
          background: 'var(--primary)',
        }}
      >
        <div
          style={{
            width: '100%',
            minWidth: '320px',
          }}
        >
          <div style={navFrameStyle}>
            <nav
              aria-label="상단 게시판 네비게이션"
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                overflowX: 'auto',
                whiteSpace: 'nowrap',
                minHeight: '52px',
              }}
            >
              <SwitchToMobileButton />
              <Link
                href="/"
                style={{
                  fontSize: '13px',
                  fontWeight: 800,
                  color: 'var(--primary)',
                  padding: '8px 12px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255,255,255,0.95)',
                }}
              >
                전체 게시판
              </Link>
              {boards.map((board) => (
                <Link
                  key={board.slug}
                  href={`/boards/${board.slug}`}
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#ffffff',
                    padding: '8px 10px',
                    borderRadius: '999px',
                  }}
                >
                  {board.name}
                </Link>
              ))}
              <span
                style={{
                  width: '1px',
                  alignSelf: 'stretch',
                  background: 'rgba(255,255,255,0.28)',
                  margin: '8px 4px',
                }}
              />
              <Link href="/search" style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff', padding: '8px 10px' }}>
                통합 검색
              </Link>
              <Link href="/mypage" style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff', padding: '8px 10px' }}>
                마이페이지
              </Link>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
