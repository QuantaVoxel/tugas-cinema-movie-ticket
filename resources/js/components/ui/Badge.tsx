import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant =
    | 'neutral'
    | 'blue'
    | 'red'
    | 'info'
    | 'danger'
    | 'success'
    | 'warning'
    | 'muted';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    variant?: BadgeVariant;
    icon?: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
    neutral:
        'border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]',
    blue: 'border border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info-text)]',
    info: 'border border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info-text)]',
    red: 'border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]',
    danger: 'border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]',
    success:
        'border border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-text)]',
    warning:
        'border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]',
    muted: 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
};

export function Badge({
    variant = 'neutral',
    icon,
    className,
    children,
    ...props
}: BadgeProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[11px] leading-none font-medium',
                VARIANT_CLASSES[variant],
                className,
            )}
            {...props}
        >
            {icon}
            {children}
        </span>
    );
}
