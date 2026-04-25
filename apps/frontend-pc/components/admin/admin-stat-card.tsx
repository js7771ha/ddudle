import type { HTMLAttributes, ReactNode } from 'react';

type AdminStatCardTone = 'default' | 'success' | 'warning' | 'danger';

type AdminStatCardProps = HTMLAttributes<HTMLElement> & {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  tone?: AdminStatCardTone;
};

export function AdminStatCard({
  label,
  value,
  hint,
  tone = 'default',
  children,
  ...props
}: AdminStatCardProps) {
  return (
    <article data-admin-stat-card data-tone={tone} {...props}>
      <p>{label}</p>
      <strong>{value}</strong>
      {hint ? <p>{hint}</p> : null}
      {children}
    </article>
  );
}
