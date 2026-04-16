import Link from 'next/link';
import type { AdminPermission } from './admin-types';

export const adminNavItems = [
  { href: '/admin/boards', label: '게시판 관리', permission: 'board.manage' },
  { href: '/admin/members', label: '회원 관리', permission: 'member.manage' },
  { href: '/admin/reports', label: '신고 검토', permission: 'moderation.manage' },
  { href: '/admin/ads', label: '광고 정책', permission: 'ads.manage' },
] as const satisfies ReadonlyArray<{
  href: string;
  label: string;
  permission: AdminPermission;
}>;

const adminPermissions = adminNavItems.map((item) => item.permission);

export function hasAdminConsoleAccess(permissions: string[]) {
  return permissions.some((permission) => adminPermissions.includes(permission as AdminPermission));
}

export function hasAdminPermission(permissions: string[], requiredPermission: AdminPermission) {
  return permissions.includes(requiredPermission);
}

export function getVisibleAdminNavItems(permissions: string[]) {
  return adminNavItems.filter((item) => hasAdminPermission(permissions, item.permission));
}

export function AdminNav({ permissions }: { permissions: string[] }) {
  const items = getVisibleAdminNavItems(permissions);

  return (
    <nav aria-label="운영 메뉴">
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href}>{item.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
