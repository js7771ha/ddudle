import Link from 'next/link';

type SiteHeaderProps = {
  canAccessAdmin: boolean;
};

export function SiteHeader({ canAccessAdmin }: SiteHeaderProps) {
  return (
    <header>
      <div>
        <Link href="/">떠들</Link>
      </div>
      <nav aria-label="주요 메뉴">
        <Link href="/">홈</Link>{' '}
        <Link href="/login">로그인</Link>{' '}
        <Link href="/register">회원가입</Link>{' '}
        {canAccessAdmin ? <Link href="/admin">운영 콘솔</Link> : null}
      </nav>
    </header>
  );
}
