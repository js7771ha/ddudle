import Image from 'next/image';
import Link from 'next/link';
import type { SessionUser } from '../lib/auth';
import { BoardNavMenu, type HeaderBoardMenuItem } from './board-nav-menu';
import { HeaderUserMenu } from './header-user-menu';

const pageFrameMaxWidth = '1204px';
const pageHorizontalPadding = '24px';
const navFrameStyle = {
  width: '100%',
  maxWidth: pageFrameMaxWidth,
  margin: '0 auto',
  padding: `0 ${pageHorizontalPadding}`,
  boxSizing: 'border-box',
} satisfies React.CSSProperties;

type SiteHeaderProps = {
  boards: HeaderBoardMenuItem[];
  canAccessAdmin: boolean;
  user: SessionUser | null;
};

export function SiteHeader({ boards, canAccessAdmin, user }: SiteHeaderProps) {
  return (
    <header className="site-header" style={{
      backgroundColor: 'var(--bg-main)',
      borderBottom: '1px solid #c7cfdd',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)'
    }}>
      <div
        className="header-inner"
        data-header-primary="true"
        style={{
          width: '100%',
          maxWidth: pageFrameMaxWidth,
          margin: '0 auto',
          padding: `0 ${pageHorizontalPadding}`,
          boxSizing: 'border-box',
          height: '74px',
          display: 'grid',
          gridTemplateColumns: '170px minmax(0, 1fr) 220px',
          alignItems: 'center',
          gap: '16px',
          background: '#ffffff',
        }}
      >
        <div className="logo" style={{ flexShrink: 0 }}>
          <Link href="/" aria-label="떠들 beta 홈" style={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
            <Image
              src="/logo.png"
              alt="떠들 beta"
              width={1102}
              height={226}
              priority
              style={{ width: '140px', height: 'auto', display: 'block' }}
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

        <div className="header-center" style={{ minWidth: 0 }}>
          <form action="/search" style={{ display: 'flex', alignItems: 'stretch', height: '42px' }}>
            <input
              name="q"
              placeholder="갤러리 검색"
              style={{
                flex: 1,
                minWidth: 0,
                padding: '0 12px',
                border: '2px solid var(--primary)',
                borderRight: 'none',
                borderRadius: 0,
                outline: 'none',
                fontSize: '13px',
                backgroundColor: '#ffffff',
              }}
            />
            <button type="submit" style={{
              width: '44px',
              border: '2px solid var(--primary)',
              background: 'var(--primary)',
              color: 'white',
              borderRadius: 0,
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 700,
            }}>
              🔍
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#5b6576', whiteSpace: 'nowrap' }}>
          {user ? (
            <HeaderUserMenu canAccessAdmin={canAccessAdmin} nickname={user.nickname} />
          ) : (
            <>
              <Link href="/login" style={utilityTextLinkStyle}>로그인</Link>
              <span>/</span>
              <Link href="/register" style={utilityTextLinkStyle}>회원가입</Link>
            </>
          )}
        </div>
      </div>

      <div
        data-header-nav="true"
        style={{
          width: '100%',
          borderTop: '1px solid var(--primary-hover)',
          background: 'var(--primary)',
        }}
      >
        <div
          style={{
            width: '100%',
          }}
        >
          <div style={navFrameStyle}>
            <nav
              aria-label="상단 게시판 네비게이션"
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                overflow: 'visible',
                whiteSpace: 'nowrap',
                minHeight: '46px',
              }}
            >
              <BoardNavMenu boards={boards} />
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

const utilityTextLinkStyle = {
  color: '#5b6576',
  fontSize: '11px',
  fontWeight: 700,
  textDecoration: 'none',
  whiteSpace: 'nowrap',
} satisfies React.CSSProperties;
