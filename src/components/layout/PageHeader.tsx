import type { ReactNode } from 'react';
import { Link } from '../../router/RouterProvider';

export interface SubNavLink {
  label: string;
  to: string;
  active: boolean;
}

export interface PageHeaderProps {
  kicker?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  subNav?: readonly SubNavLink[];
}

export function PageHeader({ kicker, title, description, action, subNav }: PageHeaderProps) {
  const hasSubNav = Boolean(subNav && subNav.length > 0);

  return (
    <div className={['space-y-5 border-b border-hairline', hasSubNav ? 'pb-0' : 'pb-6'].join(' ')}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          {kicker ? (
            <p className="text-xs font-medium text-muted">{kicker}</p>
          ) : null}
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            {title}
          </h1>
          {description ? (
            <p className="text-sm sm:text-base text-muted max-w-2xl leading-relaxed">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      {hasSubNav && subNav ? (
        <nav aria-label="Section navigation" className="flex items-center gap-4 sm:gap-6 overflow-x-auto pt-1">
          {subNav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={item.active ? 'page' : undefined}
              className={[
                'pb-3 -mb-px text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors duration-150',
                item.active
                  ? 'border-shutter text-ink'
                  : 'border-transparent text-muted hover:text-ink',
              ].join(' ')}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
