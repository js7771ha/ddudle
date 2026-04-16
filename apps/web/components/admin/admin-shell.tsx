import Link from 'next/link';
import type { ReactNode } from 'react';
import { AdminNav } from './admin-nav';

type AdminShellProps = {
  permissions: string[];
  children: ReactNode;
};

export function AdminShell({ permissions, children }: AdminShellProps) {
  return (
    <main>
      <header>
        <p>
          <Link href="/">공개 서비스로 돌아가기</Link>
        </p>
        <h1>운영 콘솔</h1>
        <p>운영 권한이 있는 모듈만 노출됩니다.</p>
      </header>
      <div>
        <aside>
          <AdminNav permissions={permissions} />
        </aside>
        <section>{children}</section>
      </div>
    </main>
  );
}
