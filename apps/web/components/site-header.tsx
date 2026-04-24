import Link from 'next/link';

type SiteHeaderProps = {
  canAccessAdmin: boolean;
};

export function SiteHeader({ canAccessAdmin }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="logo">
          <Link href="/">떠들</Link>
        </div>
        
        <div className="header-center">
          <form action="/search" className="search-bar">
            <input name="q" placeholder="게시글, 게시판 검색..." />
            <button type="submit">🔍</button>
          </form>
        </div>

        <nav className="header-right">
          <Link href="/">홈</Link>
          <Link href="/login">로그인</Link>
          {canAccessAdmin && <Link href="/admin">운영</Link>}
        </nav>
      </div>
    </header>
  );
}
