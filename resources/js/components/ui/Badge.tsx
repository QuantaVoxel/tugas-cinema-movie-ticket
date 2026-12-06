import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant =
    | 'neutral'
    | 'blue'
    | 'red'
    | 'success'
    | 'warning'
    | 'muted';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    variant?: BadgeVariant;
    icon?: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
    neutral: 'bg-[#F3F4F6] text-[#23262D]',
    blue: 'bg-[#6DBFE6]/18 text-[#1D7FA8]',
    red: 'bg-[#E8402F]/12 text-[#C42D1E]',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200/70',
    muted: 'bg-[#F8F8F9] text-[#6B7078] border border-[#E6E8EB]',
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
