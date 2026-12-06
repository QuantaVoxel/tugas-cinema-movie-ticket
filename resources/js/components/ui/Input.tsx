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
    'w-full rounded-[12px] border border-[#E6E8EB] bg-white px-3.5 text-sm text-[#23262D] placeholder:text-[#8A8F98] transition-colors duration-150 focus:border-[#6DBFE6] focus:outline-2 focus:outline-[#6DBFE6] focus:outline-offset-2 disabled:cursor-not-allowed disabled:bg-[#F3F4F6] disabled:text-[#8A8F98]';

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
                    className="block text-xs font-medium text-[#23262D]"
                >
                    {label}
                </label>
            )}
            <div className="relative flex items-center">
                {leftSlot && (
                    <span className="pointer-events-none absolute left-3.5 text-[#8A8F98]">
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
                            ? 'border-[#C94132] bg-[#FFF9F8]'
                            : 'hover:border-[#D5D8DD]',
                        className,
                    )}
                    {...props}
                />
                {rightSlot && (
                    <span className="absolute right-3 text-[#8A8F98]">
                        {rightSlot}
                    </span>
                )}
            </div>
            {error ? (
                <p className="text-xs font-medium text-[#B83225]">{error}</p>
            ) : hint ? (
                <p className="text-xs text-[#8A8F98]">{hint}</p>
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
                    className="block text-xs font-medium text-[#23262D]"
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
                        ? 'border-[#C94132] bg-[#FFF9F8]'
                        : 'hover:border-[#D5D8DD]',
                    className,
                )}
                {...props}
            />
            {error ? (
                <p className="text-xs font-medium text-[#B83225]">{error}</p>
            ) : hint ? (
                <p className="text-xs text-[#8A8F98]">{hint}</p>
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
                    className="block text-xs font-medium text-[#23262D]"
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
                        ? 'border-[#C94132] bg-[#FFF9F8]'
                        : 'hover:border-[#D5D8DD]',
                    className,
                )}
                {...props}
            >
                {children}
            </select>
            {error ? (
                <p className="text-xs font-medium text-[#B83225]">{error}</p>
            ) : hint ? (
                <p className="text-xs text-[#8A8F98]">{hint}</p>
            ) : null}
        </div>
    );
}
