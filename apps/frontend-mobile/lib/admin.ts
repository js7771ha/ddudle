const mobileAdminPermissions = [
  'board.manage',
  'member.manage',
  'moderation.manage',
  'ads.manage',
] as const;

export function hasMobileAdminConsoleAccess(permissions: string[]) {
  return permissions.some((permission) =>
    mobileAdminPermissions.includes(permission as (typeof mobileAdminPermissions)[number]),
  );
}
