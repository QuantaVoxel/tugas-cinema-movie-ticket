import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    elevated?: boolean;
    surface?: 'white' | 'soft';
}

export function Card({
    elevated = false,
    surface = 'white',
    className,
    ...props
}: CardProps) {
    return (
        <div
            className={cn(
                'rounded-[20px] border border-[#EEF0F2] transition-shadow duration-150 ease-out',
                surface === 'white' ? 'bg-white' : 'bg-[#F8F8F9]',
                elevated
                    ? 'shadow-[0_18px_45px_rgba(30,40,60,0.08)]'
                    : 'shadow-[0_4px_16px_rgba(30,40,60,0.04)]',
                className,
            )}
            {...props}
        />
    );
}

export function CardHeader({
    className,
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn(
                'flex items-start justify-between gap-4 px-6 pt-6 pb-3',
                className,
            )}
            {...props}
        />
    );
}

export function CardTitle({
    className,
    ...props
}: HTMLAttributes<HTMLHeadingElement>) {
    return (
        <h3
            className={cn(
                'text-[15px] leading-5 font-bold text-[#23262D]',
                className,
            )}
            {...props}
        />
    );
}

export function CardDescription({
    className,
    ...props
}: HTMLAttributes<HTMLParagraphElement>) {
    return (
        <p
            className={cn('text-xs leading-5 text-[#8A8F98]', className)}
            {...props}
        />
    );
}

export function CardContent({
    className,
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    return <div className={cn('px-6 pb-6', className)} {...props} />;
}

export function CardFooter({
    className,
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn(
                'flex items-center justify-end gap-3 border-t border-[#EEF0F2] px-6 py-4',
                className,
            )}
            {...props}
        />
    );
}
