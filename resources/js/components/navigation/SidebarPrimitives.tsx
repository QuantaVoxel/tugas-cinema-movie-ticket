import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { AuthUser } from '@/types';

export function BrandShieldMark({
    size = 'md',
    className,
}: {
    size?: 'sm' | 'md';
    className?: string;
}) {
    const dim =
        size === 'sm' ? 'h-8 w-8 rounded-[10px]' : 'h-9 w-9 rounded-[11px]';

    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center justify-center bg-[var(--accent-primary)] font-display text-sm font-extrabold tracking-tight text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] select-none',
                dim,
                className,
            )}
            aria-hidden="true"
        >
            M
        </span>
    );
}

export function HamburgerIcon() {
    return (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M4 6h16" />
            <path d="M4 12h16" />
            <path d="M4 18h16" />
        </svg>
    );
}

export function LogoutIcon({ className }: { className?: string }) {
    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={className}
        >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
    );
}

export function SidebarTooltip({
    label,
    badge,
    show,
}: {
    label: string;
    badge?: string | number;
    show: boolean;
}) {
    if (!show) {
        return null;
    }

    return (
        <span
            role="tooltip"
            className="pointer-events-none absolute top-1/2 left-[calc(100%+10px)] z-50 inline-flex -translate-y-1/2 items-center gap-2 rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-[var(--text-primary)] opacity-0 shadow-[var(--shadow-elevated)] transition-opacity duration-150 group-focus-within:opacity-100 group-focus-within:delay-0 group-hover:opacity-100 group-hover:delay-100"
        >
            <span>{label}</span>
            {badge !== undefined && badge !== null && badge !== '' && (
                <span className="inline-flex min-w-4.5 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-on-accent)] tabular-nums">
                    {badge}
                </span>
            )}
        </span>
    );
}

export function SidebarCollapseToggle({
    collapsed,
    onToggle,
    className,
}: {
    collapsed: boolean;
    onToggle: () => void;
    className?: string;
}) {
    const label = collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar';

    return (
        <div className={cn('group relative inline-flex', className)}>
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={!collapsed}
                aria-label={label}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[9px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] focus-ring transition-colors duration-150 hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
                {collapsed ? (
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <rect width="18" height="18" x="3" y="3" rx="3" />
                        <path d="M9 3v18" />
                        <path d="m14 9 3 3-3 3" />
                    </svg>
                ) : (
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <rect width="18" height="18" x="3" y="3" rx="3" />
                        <path d="M9 3v18" />
                        <path d="m16 15-3-3 3-3" />
                    </svg>
                )}
            </button>
            <SidebarTooltip label={label} show={collapsed} />
        </div>
    );
}

export type SidebarNavTone = 'primary' | 'secondary' | 'admin';

export interface SidebarNavItemProps {
    href: string;
    label: string;
    icon: ReactNode;
    active?: boolean;
    collapsed?: boolean;
    tone?: SidebarNavTone;
    badge?: number;
    onClick?: () => void;
    className?: string;
}

export function SidebarNavItem({
    href,
    label,
    icon,
    active = false,
    collapsed = false,
    tone = 'primary',
    badge,
    onClick,
    className,
}: SidebarNavItemProps) {
    const hasBadge = typeof badge === 'number' && badge > 0;

    const activeContainerClasses =
        tone === 'secondary'
            ? 'bg-[var(--accent-secondary-soft)] font-semibold text-[var(--text-primary)]'
            : 'bg-[var(--accent-primary-soft)] font-semibold text-[var(--text-primary)]';

    const inactiveContainerClasses =
        tone === 'admin'
            ? 'bg-[var(--accent-primary-soft)]/70 font-medium text-[var(--accent-primary-ink)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--text-primary)]'
            : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]';

    const activeBarClass =
        tone === 'secondary'
            ? 'bg-[var(--accent-secondary-ink)]'
            : 'bg-[var(--accent-primary)]';

    const activeIconClass =
        tone === 'secondary'
            ? 'text-[var(--accent-secondary-ink)]'
            : 'text-[var(--accent-primary-ink)]';

    const inactiveIconClass =
        tone === 'admin'
            ? 'text-[var(--accent-primary-ink)]'
            : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]';

    return (
        <div
            className={cn(
                'group relative flex w-full items-center',
                collapsed ? 'justify-center' : 'justify-stretch',
            )}
        >
            {active && (
                <span
                    aria-hidden="true"
                    className={cn(
                        'pointer-events-none absolute top-2 bottom-2 z-10 w-[3px] rounded-r-full',
                        collapsed ? '-left-3' : 'left-0',
                        activeBarClass,
                    )}
                />
            )}

            <Link
                href={href}
                onClick={onClick}
                aria-current={active ? 'page' : undefined}
                aria-label={collapsed ? label : undefined}
                className={cn(
                    'relative flex items-center rounded-[12px] focus-ring transition-colors duration-150 ease-out',
                    collapsed
                        ? 'h-11 w-11 justify-center p-0'
                        : 'w-full justify-between gap-2.5 px-3 py-2.5 text-[13px] leading-[18px]',
                    active ? activeContainerClasses : inactiveContainerClasses,
                    className,
                )}
            >
                <span
                    className={cn(
                        'flex min-w-0 items-center',
                        collapsed ? 'justify-center' : 'gap-3',
                    )}
                >
                    <span
                        className={cn(
                            'inline-flex shrink-0 items-center justify-center transition-colors duration-150',
                            active ? activeIconClass : inactiveIconClass,
                        )}
                    >
                        {icon}
                    </span>
                    {!collapsed && (
                        <span className="truncate whitespace-nowrap">
                            {label}
                        </span>
                    )}
                </span>

                {!collapsed && hasBadge && (
                    <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-on-accent)] tabular-nums">
                        {badge}
                    </span>
                )}

                {collapsed && hasBadge && (
                    <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 font-mono text-[9px] font-bold text-[var(--text-on-accent)] tabular-nums ring-2 ring-[var(--bg-surface)]"
                    >
                        {badge > 99 ? '99+' : badge}
                    </span>
                )}
            </Link>

            <SidebarTooltip
                label={label}
                badge={hasBadge ? badge : undefined}
                show={collapsed}
            />
        </div>
    );
}

export function UserAvatar({
    user,
    size = 'md',
    className,
}: {
    user: AuthUser | null;
    size?: 'sm' | 'md';
    className?: string;
}) {
    const dim =
        size === 'sm'
            ? 'h-7 w-7 rounded-[8px] text-[10px]'
            : 'h-8 w-8 rounded-[10px] text-xs';

    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center justify-center overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-bold text-[var(--text-primary)]',
                dim,
                className,
            )}
        >
            {user?.avatar_url ? (
                <img
                    src={user.avatar_url}
                    alt={user.name}
                    className="h-full w-full object-cover"
                />
            ) : user ? (
                user.name.slice(0, 2).toUpperCase()
            ) : (
                <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M5 20a7 7 0 0 1 14 0" />
                </svg>
            )}
        </span>
    );
}
