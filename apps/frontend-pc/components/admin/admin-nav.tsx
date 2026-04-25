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

type AdminNavProps = {
  permissions: string[];
  currentPath?: string;
};

function isAdminNavItemActive(itemHref: string, currentPath?: string) {
  if (!currentPath) {
    return false;
  }

  return currentPath === itemHref || currentPath.startsWith(`${itemHref}/`);
}

export function AdminNav({ permissions, currentPath }: AdminNavProps) {
  const items = getVisibleAdminNavItems(permissions);

  return (
    <nav
      aria-label="운영 메뉴"
      data-admin-nav=""
      style={{
        display: 'grid',
        gap: '0.5rem',
      }}
    >
      <ul
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'grid',
          gap: '0.5rem',
        }}
      >
        {items.map((item) => {
          const isActive = isAdminNavItemActive(item.href, currentPath);

          return (
            <li
              key={item.href}
              data-admin-nav-item-active={isActive ? 'true' : undefined}
            >
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  minHeight: '2.75rem',
                  padding: '0.875rem 1rem',
                  borderRadius: '0.875rem',
                  border: isActive ? '1px solid rgba(79, 70, 229, 0.18)' : '1px solid transparent',
                  background: isActive ? 'var(--primary-bg)' : 'transparent',
                  color: isActive ? 'var(--primary)' : 'var(--text-primary)',
                  fontSize: '0.95rem',
                  fontWeight: isActive ? 700 : 600,
                  boxShadow: isActive ? '0 10px 24px rgba(79, 70, 229, 0.10)' : 'none',
                }}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
