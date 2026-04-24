import Link from 'next/link';

type SiteHeaderProps = {
  canAccessAdmin: boolean;
};

export function SiteHeader({ canAccessAdmin }: SiteHeaderProps) {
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
        maxWidth: '1240px', 
        margin: '0 auto', 
        padding: '0 20px', 
        height: '64px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between' 
      }}>
        <div className="logo" style={{ fontSize: '26px', fontWeight: 900, color: 'var(--primary)', letterSpacing: '-1.5px' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>떠들</span>
            <span style={{ fontSize: '12px', backgroundColor: 'var(--primary)', color: 'white', padding: '1px 6px', borderRadius: '4px', verticalAlign: 'middle' }}>beta</span>
          </Link>
        </div>
        
        <div className="header-center" style={{ flex: 1, maxWidth: '500px', margin: '0 40px' }}>
          <form action="/search" style={{ position: 'relative', display: 'flex' }}>
            <input 
              name="q" 
              placeholder="관심 있는 주제를 검색해보세요" 
              style={{ 
                width: '100%', 
                padding: '10px 48px 10px 16px', 
                border: '2px solid var(--primary)', 
                borderRadius: '8px', 
                outline: 'none',
                fontSize: '14px',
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
          <Link href="/" className="hover:text-primary">전체게시판</Link>
          <Link href="#" className="hover:text-primary" style={{ color: 'var(--popular)' }}>🔥 인기게시판</Link>
          {canAccessAdmin && <Link href="/admin" style={{ color: 'var(--danger)' }}>Admin</Link>}
        </nav>
      </div>
    </header>
  );
}
