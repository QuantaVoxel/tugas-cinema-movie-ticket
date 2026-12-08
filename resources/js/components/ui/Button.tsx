import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant =
    | 'primary'
    | 'secondary'
    | 'outline'
    | 'accent'
    | 'ghost';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    isLoading?: boolean;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    primary:
        'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] hover:-translate-y-px hover:bg-[var(--accent-primary-hover)] active:translate-y-0',
    secondary:
        'border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:-translate-y-px hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] active:translate-y-0',
    outline:
        'border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-card)] hover:-translate-y-px hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-elevated)] active:translate-y-0',
    accent: 'bg-[var(--accent-secondary)] text-[var(--text-on-accent)] shadow-[0_6px_16px_var(--accent-secondary-glow)] hover:-translate-y-px hover:bg-[var(--accent-secondary-hover)] active:translate-y-0',
    ghost: 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
    sm: 'h-9 rounded-[10px] px-3.5 text-xs font-medium gap-1.5',
    md: 'h-11 rounded-[12px] px-5 text-sm font-semibold gap-2',
    lg: 'h-12 rounded-[14px] px-6 text-sm font-semibold gap-2',
    icon: 'h-11 w-11 rounded-[12px] p-0 justify-center',
};

export function Button({
    variant = 'primary',
    size = 'md',
    isLoading = false,
    leftIcon,
    rightIcon,
    className,
    disabled,
    type = 'button',
    children,
    ...props
}: ButtonProps) {
    const isDisabled = disabled || isLoading;

    return (
        <button
            type={type}
            disabled={isDisabled}
            className={cn(
                'focus-ring inline-flex cursor-pointer items-center justify-center whitespace-nowrap transition-all duration-150 ease-out select-none disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none',
                VARIANT_CLASSES[variant],
                SIZE_CLASSES[size],
                className,
            )}
            {...props}
        >
            {isLoading ? (
                <svg
                    className="h-4 w-4 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                >
                    <circle
                        cx="12"
                        cy="12"
                        r="9"
                        stroke="currentColor"
                        strokeOpacity="0.25"
                        strokeWidth="2.5"
                    />
                    <path
                        d="M21 12a9 9 0 0 0-9-9"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                    />
                </svg>
            ) : (
                leftIcon
            )}
            {children}
            {!isLoading && rightIcon}
        </button>
    );
}
