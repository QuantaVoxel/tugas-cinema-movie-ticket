import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
    rounded?: 'sm' | 'md' | 'lg' | 'full';
}

const ROUNDED_CLASSES: Record<NonNullable<SkeletonProps['rounded']>, string> = {
    sm: 'rounded-[6px]',
    md: 'rounded-[12px]',
    lg: 'rounded-[20px]',
    full: 'rounded-full',
};

export function Skeleton({
    rounded = 'md',
    className,
    ...props
}: SkeletonProps) {
    return (
        <div
            aria-hidden="true"
            className={cn(
                'animate-pulse bg-[var(--bg-subtle)]',
                ROUNDED_CLASSES[rounded],
                className,
            )}
            {...props}
        />
    );
}
