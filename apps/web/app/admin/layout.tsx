import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { AdminShell } from '../../components/admin/admin-shell';
import { hasAdminConsoleAccess } from '../../components/admin/admin-nav';
import { getSessionUser } from '../../lib/auth';

export const dynamic = 'force-dynamic';

type AdminLayoutProps = {
  children: ReactNode;
};

export default async function AdminLayout({ children }: AdminLayoutProps) {
  const user = await getSessionUser();

  if (!user || user.status !== 'active' || !hasAdminConsoleAccess(user.permissions)) {
    notFound();
  }

  return <AdminShell permissions={user.permissions}>{children}</AdminShell>;
}
