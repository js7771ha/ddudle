import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { AdminShell } from '../../components/admin/admin-shell';
import { hasAdminConsoleAccess } from '../../components/admin/admin-nav';
import { getSessionUser } from '../../lib/auth';

export const dynamic = 'force-dynamic';

type AdminLayoutProps = {
  children: ReactNode;
};

const adminChromePolicy = `
  #global-top-leaderboard-shell {
    display: none !important;
  }

  .sidebar-right {
    display: none !important;
  }

  .app-container {
    max-width: 1648px !important;
    grid-template-columns: 1fr !important;
  }
`;

export default async function AdminLayout({ children }: AdminLayoutProps) {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminConsoleAccess(user.permissions)) {
    notFound();
  }

  return (
    <>
      <style>{adminChromePolicy}</style>
      <AdminShell permissions={user.permissions}>{children}</AdminShell>
    </>
  );
}
