import {
    useId,
    type InputHTMLAttributes,
    type ReactNode,
    type SelectHTMLAttributes,
    type TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/lib/utils';

interface BaseFieldProps {
    label?: string;
    hint?: string;
    error?: string;
    containerClassName?: string;
}

const CONTROL_BASE_CLASSES =
    'w-full rounded-[12px] border border-[var(--border-control)] bg-[var(--bg-surface)] dark:bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:border-[var(--focus-ring)] focus:outline-2 focus:outline-[var(--focus-ring)] focus:outline-offset-2 disabled:cursor-not-allowed disabled:border-[var(--border-subtle)] disabled:bg-[var(--bg-subtle)] disabled:text-[var(--text-muted)]';

export interface InputProps
    extends InputHTMLAttributes<HTMLInputElement>, BaseFieldProps {
    leftSlot?: ReactNode;
    rightSlot?: ReactNode;
}

export function Input({
    label,
    hint,
    error,
    leftSlot,
    rightSlot,
    containerClassName,
    className,
    id,
    ...props
}: InputProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
        <div className={cn('space-y-1.5', containerClassName)}>
            {label && (
                <label
                    htmlFor={inputId}
                    className="block text-xs font-medium text-[var(--text-primary)]"
                >
                    {label}
                </label>
            )}
            <div className="relative flex items-center">
                {leftSlot && (
                    <span className="pointer-events-none absolute left-3.5 text-[var(--text-muted)]">
                        {leftSlot}
                    </span>
                )}
                <input
                    id={inputId}
                    aria-invalid={error ? true : undefined}
                    className={cn(
                        CONTROL_BASE_CLASSES,
                        'h-11',
                        leftSlot ? 'pl-10' : undefined,
                        rightSlot ? 'pr-10' : undefined,
                        error
                            ? 'border-[var(--status-danger-text)] bg-[var(--status-danger-bg)]'
                            : 'hover:border-[var(--border-control-hover)]',
                        className,
                    )}
                    {...props}
                />
                {rightSlot && (
                    <span className="absolute right-3 text-[var(--text-muted)]">
                        {rightSlot}
                    </span>
                )}
            </div>
            {error ? (
                <p className="text-xs font-medium text-[var(--status-danger-text)]">
                    {error}
                </p>
            ) : hint ? (
                <p className="text-xs text-[var(--text-muted)]">{hint}</p>
            ) : null}
        </div>
    );
}

export interface TextareaProps
    extends TextareaHTMLAttributes<HTMLTextAreaElement>, BaseFieldProps {}

export function Textarea({
    label,
    hint,
    error,
    containerClassName,
    className,
    id,
    ...props
}: TextareaProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
        <div className={cn('space-y-1.5', containerClassName)}>
            {label && (
                <label
                    htmlFor={inputId}
                    className="block text-xs font-medium text-[var(--text-primary)]"
                >
                    {label}
                </label>
            )}
            <textarea
                id={inputId}
                aria-invalid={error ? true : undefined}
                className={cn(
                    CONTROL_BASE_CLASSES,
                    'min-h-[96px] py-2.5 leading-relaxed',
                    error
                        ? 'border-[var(--status-danger-text)] bg-[var(--status-danger-bg)]'
                        : 'hover:border-[var(--border-control-hover)]',
                    className,
                )}
                {...props}
            />
            {error ? (
                <p className="text-xs font-medium text-[var(--status-danger-text)]">
                    {error}
                </p>
            ) : hint ? (
                <p className="text-xs text-[var(--text-muted)]">{hint}</p>
            ) : null}
        </div>
    );
}

export interface SelectProps
    extends SelectHTMLAttributes<HTMLSelectElement>, BaseFieldProps {}

export function Select({
    label,
    hint,
    error,
    containerClassName,
    className,
    id,
    children,
    ...props
}: SelectProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
        <div className={cn('space-y-1.5', containerClassName)}>
            {label && (
                <label
                    htmlFor={inputId}
                    className="block text-xs font-medium text-[var(--text-primary)]"
                >
                    {label}
                </label>
            )}
            <select
                id={inputId}
                aria-invalid={error ? true : undefined}
                className={cn(
                    CONTROL_BASE_CLASSES,
                    'h-11 cursor-pointer pr-8',
                    error
                        ? 'border-[var(--status-danger-text)] bg-[var(--status-danger-bg)]'
                        : 'hover:border-[var(--border-control-hover)]',
                    className,
                )}
                {...props}
            >
                {children}
            </select>
            {error ? (
                <p className="text-xs font-medium text-[var(--status-danger-text)]">
                    {error}
                </p>
            ) : hint ? (
                <p className="text-xs text-[var(--text-muted)]">{hint}</p>
            ) : null}
        </div>
    );
}
