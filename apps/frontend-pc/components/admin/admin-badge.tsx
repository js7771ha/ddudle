import type { HTMLAttributes, ReactNode } from 'react';

type AdminBadgeTone = 'neutral' | 'success' | 'warning' | 'danger';

type AdminBadgeProps = HTMLAttributes<HTMLSpanElement> & {
  children: ReactNode;
  tone?: AdminBadgeTone;
};

export function AdminBadge({
  children,
  tone = 'neutral',
  ...props
}: AdminBadgeProps) {
  return (
    <span data-admin-badge data-tone={tone} {...props}>
      {children}
    </span>
  );
}
