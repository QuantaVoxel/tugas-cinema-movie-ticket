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
        'bg-[#E8402F] text-white shadow-[0_8px_20px_rgba(232,64,47,0.35)] hover:-translate-y-px hover:bg-[#DC3626] hover:shadow-[0_10px_24px_rgba(232,64,47,0.42)] active:translate-y-0',
    secondary:
        'bg-[#F3F4F6] text-[#23262D] hover:-translate-y-px hover:bg-[#E8E9EC] active:translate-y-0',
    outline:
        'border border-[#E6E8EB] bg-white text-[#23262D] shadow-[0_2px_8px_rgba(30,40,60,0.04)] hover:-translate-y-px hover:border-[#D5D8DD] hover:bg-[#F8F8F9] active:translate-y-0',
    accent:
        'bg-[#6DBFE6] text-white shadow-[0_6px_16px_rgba(109,191,230,0.32)] hover:-translate-y-px hover:bg-[#58B3DF] active:translate-y-0',
    ghost: 'bg-transparent text-[#6B7078] hover:bg-[#F3F4F6] hover:text-[#23262D]',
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
                'inline-flex cursor-pointer items-center justify-center whitespace-nowrap transition-all duration-150 ease-out select-none disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none',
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
